package com.schoolmanagementsystem.dto;

import java.util.List;

/**
 * The column guide for bulk import: which resources accept a file, which columns each one reads and
 * what a cell may contain. The SPA renders this as the template it downloads and the check it runs on
 * an uploaded file, so the guide can never drift from what the server parses.
 *
 * <p>Not a {@code ResourceResponse}: it describes an operation, not a row of data (see
 * {@code specs/10-api-contract.md} §8).
 */
public record ImportCatalog(List<ImportResource> resources) {

    public record ImportResource(String resource, String label, List<ImportColumn> columns) {}

    /**
     * @param type drives how the SPA parses the cell (and masks a {@link ColumnType#PASSWORD}); the
     *     server always receives text and coerces it itself.
     * @param allowed the accepted values of an {@link ColumnType#ENUM} column, empty otherwise.
     * @param defaultValue what a blank cell becomes, {@code null} when a blank cell is an error.
     */
    public record ImportColumn(
            String name,
            boolean required,
            ColumnType type,
            String example,
            List<String> allowed,
            String defaultValue) {}

    public enum ColumnType {
        TEXT,
        EMAIL,
        INTEGER,
        ENUM,
        CHARACTER,
        PASSWORD,
    }
}
