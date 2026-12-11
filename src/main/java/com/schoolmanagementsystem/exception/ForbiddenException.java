package com.schoolmanagementsystem.exception;

/**
 * The caller is signed in and allowed to use the endpoint, but not for this target: the seven-role
 * model (decisions D12/D14/D16) lets a zonal office provision school-level accounts, not national
 * ones, and nobody clicks a second break-glass administrator into existence.
 * {@code ApiExceptionHandler} renders it as {@code 403}, like an {@code ADMIN}-only endpoint would.
 */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
