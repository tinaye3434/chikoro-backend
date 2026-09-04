package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.repository.StudentRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public Student createStudent(StudentRequest request) {
        Student student = new Student();
        student.setFirstName(request.getFirstName());
        student.setSurname(request.getSurname());
        student.setAddress(request.getAddress());
        student.setPhoneNumber(request.getPhoneNumber());
        student.setEmail(request.getEmail());
        student.setStudentNumber(generateStudentNumber());
        return studentRepository.save(student);
    }

    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    public Student getStudentById(Long studentId) {
        return studentRepository.findById(studentId)
                .orElseThrow(() ->
                        new RuntimeException("Student not found"));
    }

    public Student updateStudent(Long studentId, StudentRequest request) {
        Student student = getStudentById(studentId);

        student.setFirstName(request.getFirstName());
        student.setSurname(request.getSurname());
        student.setAddress(request.getAddress());
        student.setPhoneNumber(request.getPhoneNumber());
        student.setEmail(request.getEmail());

        return studentRepository.save(student);
    }

    public void deleteStudentById(Long studentId) {
        Student student = getStudentById(studentId);
        studentRepository.delete(student);
    }

    private String generateStudentNumber() {
        return "STU" + System.currentTimeMillis();
    }
}
