package com.cfs.BMS.entity;

import com.cfs.BMS.enums.MovieStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CatalogDefaultsTest {
    @Test
    void createsActiveCityByDefault() {
        assertTrue(City.builder().name("Pune").build().isActive());
        assertFalse(City.builder().name("Pune").active(false).build().isActive());
    }

    @Test
    void createsActiveCatalogEntries() {
        assertEquals(MovieStatus.ACTIVE, Movie.builder().build().getStatus());
        assertEquals("ACTIVE", Show.builder().build().getOperationalStatus());
    }
}
