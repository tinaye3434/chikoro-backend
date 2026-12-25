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
        Long studentEnrollmentId,
        Long programmeId,
        Long courseId,
        Long lecturerId,
        String staffType,
        Boolean classRepresentative,
        Long zoneId) {}
