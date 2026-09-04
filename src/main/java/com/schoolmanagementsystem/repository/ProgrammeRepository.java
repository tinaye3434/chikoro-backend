package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Programme;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgrammeRepository extends JpaRepository<Programme,Long> {
}
