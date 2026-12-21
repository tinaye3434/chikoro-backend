# Playbook — add a backend resource

Reference material: `../20-backend-architecture.md`, `../10-api-contract.md`,
`../11-resource-fields.md`, `../21-database-and-migrations.md`.
Example name used below: `Thing` / `/api/things` / table `things`.

## 1. Schema (only if the table is new)

`src/main/resources/db/migration/V<n>__add_things.sql`:

```sql
CREATE TABLE things (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    school_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uk_things_school_name UNIQUE (school_id, name),
    CONSTRAINT fk_things_school FOREIGN KEY (school_id) REFERENCES schools (id)
);
```

Rules: never edit `V1`; keep it valid on H2 `MODE=MariaDB`; audit columns are mandatory.

## 2. Entity

`entity/Thing.java` — `@Entity`, `@Table(name = "things")`, extend `BaseEntity`, Lombok
`@Getter`/`@Setter`, `@ManyToOne(fetch = LAZY)` for relations, no `@GeneratedValue` surprises
(`id` comes from `BaseEntity`'s subclasses pattern used by the other 22 entities — copy the closest
existing entity). Only map what the migration creates; `ddl-auto=validate` enforces it.

## 3. Repository

```java
public interface ThingRepository extends ActiveRepository<Thing> {
    boolean existsByNameIgnoreCaseAndSchoolId(String name, Long schoolId);
}
```

Add `@Lock(LockModeType.PESSIMISTIC_WRITE)` finders only if you read-then-write across rows.

## 4. Request DTO

`dto/ThingRequest.java`:

```java
public record ThingRequest(
        @NotBlank String name,
        Long schoolId) {}
```

Same record is used by `POST` and `PUT`. `schoolId` is deliberately **not** `@NotNull`: a school office's
campus comes from its session (step 6, D19), so the service — not bean validation — decides whether a
missing school is a `400`.

## 5. Mapper

`dto/EntityMapper.java` — add one branch inside `map(...)` **before** the final `throw`:

```java
if (value instanceof Thing thing) {
    return response(
            thing.getId(), "thing", thing,
            "name", thing.getName(),
            "school", ref(thing.getSchool().getId(), thing.getSchool().getName()));
}
```

`"thing"` is the `resource` string and hand-written labels are the `Reference` text. If the resource
needs a bespoke shape (like invoices), add a separate static method instead.

## 6. Service

`service/ThingService.java`:

```java
@Service
public class ThingService extends BaseCrudService<Thing, ResourceResponse> {
    private final ThingRepository repository;
    private final SchoolRepository schoolRepository;

    public ThingService(ThingRepository repository, SchoolRepository schoolRepository) {
        super(repository, "Thing");          // "Thing" is used in 404 messages
        this.repository = repository;
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(ThingRequest request) {
        return save(new Thing(), request, null);
    }

    @Transactional
    public ResourceResponse update(Long id, ThingRequest request) {
        return save(requireActive(id), request, id);
    }

    private ResourceResponse save(Thing thing, ThingRequest request, Long currentId) {
        String refusal = "A school office writes its own things";
        // A row that already sits in another campus is refused, not re-homed by an edit.
        SessionCampus.requireOwn(
                thing.getSchool() == null ? null : thing.getSchool().getId(), refusal);
        Long schoolId = SessionCampus.resolve(request.schoolId(), refusal);
        if (schoolId == null) {
            throw new BusinessValidationException("A thing needs a school");
        }
        School school = DomainSupport.require(schoolRepository, schoolId, "School");
        String name = DomainSupport.normalizedText(request.name());
        if (repository.existsByNameIgnoreCaseAndSchoolId(name, school.getId())
                && (currentId == null || !thing.getName().equals(name))) {
            throw new ConflictException("Thing name already exists for school");
        }
        thing.setName(name);
        thing.setSchool(school);
        return toResponse(repository.save(thing));
    }

    @Override
    protected ResourceResponse toResponse(Thing thing) {
        return EntityMapper.map(thing);
    }
}
```

Business rules only; no HTTP types, no `ResponseEntity`.

The campus block is not optional for a school-level resource: `SessionCampus` (`security/`) is the one
place a service reads the session's school (D19, `specs/20`). `resolve` gives a school office its own
campus without a `schoolId` in the body and a `403` for another one; `requireOwn` refuses an edit of a
row that already belongs to another campus; an office above a school still names the campus (`400` when
it leaves it out, which is why `schoolId` carries no `@NotNull`). Name the refusal from the resource's
point of view — `"A school office bills its own school"` is the precedent — and leave the reads alone:
row-level scoping is the open half of T1c.

## 7. Controller

`controller/ThingController.java` — mirror `StudentController`:

```java
@RestController
@RequestMapping("/api/things")
public class ThingController extends BaseCrudController<Thing, ThingRequest, ResourceResponse> {
    private final ThingService thingService;
    private record Filter(Long schoolId) {}

    public ThingController(ThingService thingService) { super(thingService); this.thingService = thingService; }

    @Override protected ResourceResponse createResource(ThingRequest request) { return thingService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ThingRequest request) { return thingService.update(id, request); }
    @Override protected Specification<Thing> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId());
        return Specifications.all(Specifications.equal("school.id", filter.schoolId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("name"); }
}
```

Only add filters for params that already exist in `QueryParameters` (see
`../31-frontend-backend-sync.md` §C).

## 8. Tests

Extend `src/test/java/com/schoolmanagementsystem/BackendWorkflowTests.java`: create (201, envelope
shape), list with `?sort=name,desc`, filtered list, duplicate (409), unknown parent (404), delete
(204 → list no longer contains it), invalid sort field (400).

## 9. Specs + verify

1. `../10-api-contract.md`: add the row to the filter/sort matrix.
2. `../11-resource-fields.md`: add the response row and the request row; document bare ids/quirks.
3. `../00-domain-and-scope.md`: update the status matrix if a UI module now has an API.
4. `mvn -B test`, then `mvn spring-boot:run` and check `GET /api/things` + `/v3/api-docs`.
5. Frontend half: `add-frontend-module.md`.
