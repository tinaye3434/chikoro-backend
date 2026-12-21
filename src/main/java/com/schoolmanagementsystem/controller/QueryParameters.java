package com.schoolmanagementsystem.controller;

record QueryParameters(
        Long schoolId,
        Long studentId,
        Long termId,
        Long classCourseId,
        Long attendanceSessionId,
        Long invoiceId,
        String status,
        Long academicYearId,
        Long schoolClassId,
        Long classAcademicYearId,
        Long courseId,
        Long lecturerId,
        String staffType,
        Long zoneId) {}
