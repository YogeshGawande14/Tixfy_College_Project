package com.cfs.BMS.entity;

import com.cfs.BMS.enums.MovieStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EntityBuilderDefaultsTest {

    @Test
    void cityBuilderKeepsCitiesActiveByDefault() {
        assertTrue(City.builder().name("Pune").build().isActive());
    }

    @Test
    void movieBuilderKeepsMoviesActiveByDefault() {
        assertEquals(MovieStatus.ACTIVE, Movie.builder().title("Demo").build().getStatus());
    }

    @Test
    void showBuilderKeepsShowsActiveByDefault() {
        assertEquals("ACTIVE", Show.builder().build().getOperationalStatus());
    }
}
