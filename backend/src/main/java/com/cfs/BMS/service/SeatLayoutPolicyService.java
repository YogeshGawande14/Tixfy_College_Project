package com.cfs.BMS.service;

import com.cfs.BMS.entity.Screen;
import com.cfs.BMS.entity.Seat;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Service
public class SeatLayoutPolicyService {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    public BigDecimal validateAndPrice(Screen screen, List<Seat> seats, Double fallbackPrice) {
        JsonNode layout = parse(screen);
        if (layout == null) return BigDecimal.valueOf(fallbackPrice).multiply(BigDecimal.valueOf(seats.size()));
        JsonNode rules = layout.path("bookingRules");
        int maxSeats = Math.min(10, rules.path("maxSeatsPerBooking").asInt(10));
        int minSeats = Math.max(1, rules.path("minSeatsRequired").asInt(1));
        if (seats.size() < minSeats) reject("Select at least " + minSeats + " seats to continue.");
        if (seats.size() > maxSeats) reject("This theatre allows up to " + maxSeats + " seats per booking.");

        Map<String, JsonNode> tierByRow = new HashMap<>();
        for (JsonNode tier : layout.path("tiers")) for (JsonNode row : tier.path("rows"))
            tierByRow.put(row.asText().toUpperCase(Locale.ROOT), tier);
        Map<String, List<Seat>> selectedByTier = new LinkedHashMap<>();
        Map<String, JsonNode> selectedTierRules = new HashMap<>();
        for (Seat seat : seats) {
            JsonNode tier = tierByRow.get(seat.getRow().toUpperCase(Locale.ROOT));
            String tierId = tier == null ? "__show_default__" : tier.path("tierId").asText();
            selectedByTier.computeIfAbsent(tierId, ignored -> new ArrayList<>()).add(seat);
            if (tier != null) selectedTierRules.put(tierId, tier);
        }
        if (!rules.path("allowCrossTierSelection").asBoolean(true) && selectedByTier.size() > 1)
            reject("Choose seats from one ticket section at a time.");

        BigDecimal total = BigDecimal.ZERO;
        for (var entry : selectedByTier.entrySet()) {
            JsonNode tier = selectedTierRules.get(entry.getKey());
            int count = entry.getValue().size();
            if (tier != null) {
                int min = Math.max(1, tier.path("minSeats").asInt(1));
                int max = Math.min(maxSeats, tier.path("maxSeats").asInt(maxSeats));
                if (count < min || count > max)
                    reject(tier.path("name").asText("This section") + " requires " + min + " to " + max + " seats.");
                total = total.add(tier.path("price").decimalValue().multiply(BigDecimal.valueOf(count)));
            } else {
                total = total.add(BigDecimal.valueOf(fallbackPrice).multiply(BigDecimal.valueOf(count)));
            }
        }
        return total;
    }

    public int holdTimeoutSeconds(Screen screen) {
        JsonNode layout = parse(screen);
        int seconds = layout == null ? 600 : layout.path("bookingRules").path("seatHoldTimeoutSeconds").asInt(600);
        return Math.max(60, Math.min(1800, seconds));
    }

    public Set<String> blockedSeatCodes(Screen screen) {
        JsonNode layout = parse(screen);
        Set<String> blocked = new HashSet<>();
        if (layout != null && layout.path("blockedSeats").isArray())
            layout.path("blockedSeats").forEach(node -> blocked.add(node.asText().trim().toUpperCase(Locale.ROOT)));
        return blocked;
    }

    public void validateNoSingleSeatGap(Screen screen, List<Seat> allSeats, List<Seat> selected, List<Seat> occupied) {
        JsonNode layout = parse(screen);
        if (layout == null || !layout.path("bookingRules").path("preventSingleSeatGap").asBoolean(false)) return;
        Map<String, Set<Integer>> unavailableByRow = new HashMap<>();
        for (Seat seat : occupied) unavailableByRow.computeIfAbsent(seat.getRow(), ignored -> new HashSet<>()).add(seat.getCol());
        for (Seat seat : selected) unavailableByRow.computeIfAbsent(seat.getRow(), ignored -> new HashSet<>()).add(seat.getCol());
        Map<String, Set<Integer>> selectedByRow = new HashMap<>();
        for (Seat seat : selected) selectedByRow.computeIfAbsent(seat.getRow(), ignored -> new HashSet<>()).add(seat.getCol());
        for (var row : selectedByRow.entrySet()) {
            int maxColumn = allSeats.stream().filter(seat -> row.getKey().equals(seat.getRow())).mapToInt(Seat::getCol).max().orElse(0);
            for (int column = 1; column <= maxColumn; column++) {
                if (unavailableByRow.get(row.getKey()).contains(column)) continue;
                if (column > 1 && column < maxColumn && unavailableByRow.get(row.getKey()).contains(column - 1)
                        && unavailableByRow.get(row.getKey()).contains(column + 1))
                    reject("Choose adjacent seats without leaving a single empty seat.");
            }
        }
    }

    private JsonNode parse(Screen screen) {
        if (screen == null || screen.getSeatLayoutJson() == null || screen.getSeatLayoutJson().isBlank()) return null;
        try { return MAPPER.readTree(screen.getSeatLayoutJson()); }
        catch (Exception e) { throw new ResponseStatusException(HttpStatus.CONFLICT, "This screen has an invalid seat layout."); }
    }

    private void reject(String message) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
}
