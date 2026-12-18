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
        return validateAndPrice(screen, null, seats, fallbackPrice);
    }

    public BigDecimal validateAndPrice(Screen screen, String promoSeatNumber, List<Seat> seats, Double fallbackPrice) {
        JsonNode layout = parse(screen);
        if (layout == null) return priceSeats(seats, null, promoSeatNumber, fallbackPrice);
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

        for (var entry : selectedByTier.entrySet()) {
            JsonNode tier = selectedTierRules.get(entry.getKey());
            if (tier == null) continue;
            int count = entry.getValue().size();
            int min = Math.max(1, tier.path("minSeats").asInt(1));
            int max = Math.min(maxSeats, tier.path("maxSeats").asInt(maxSeats));
            if (count < min || count > max)
                reject(tier.path("name").asText("This section") + " requires " + min + " to " + max + " seats.");
        }
        return priceSeats(seats, tierByRow, promoSeatNumber, fallbackPrice);
    }

    public String choosePromoSeatNumber(Screen screen, List<Seat> seats, Set<Long> occupiedSeatIds) {
        if (seats == null || seats.isEmpty()) return null;
        Set<String> blocked = blockedSeatCodes(screen);
        List<Seat> eligible = seats.stream()
                .filter(seat -> seat.getId() == null || occupiedSeatIds == null || !occupiedSeatIds.contains(seat.getId()))
                .filter(seat -> seat.getSeatNumber() != null
                        && !blocked.contains(seat.getSeatNumber().trim().toUpperCase(Locale.ROOT)))
                .sorted(Comparator.comparing((Seat seat) -> seat.getRow() == null ? "" : seat.getRow().toUpperCase(Locale.ROOT))
                        .thenComparing(seat -> seat.getCol() == null ? Integer.MAX_VALUE : seat.getCol())
                        .thenComparing(seat -> seat.getSeatNumber().toUpperCase(Locale.ROOT)))
                .toList();
        return eligible.stream().filter(seat -> "A1".equalsIgnoreCase(seat.getSeatNumber().trim()))
                .map(Seat::getSeatNumber).findFirst()
                .orElseGet(() -> eligible.stream().findFirst().map(Seat::getSeatNumber).orElse(null));
    }

    private BigDecimal priceSeats(List<Seat> seats, Map<String, JsonNode> tierByRow,
                                  String promoSeatNumber, Double fallbackPrice) {
        BigDecimal total = BigDecimal.ZERO;
        String promoCode = promoSeatNumber == null ? "" : promoSeatNumber.trim().toUpperCase(Locale.ROOT);
        for (Seat seat : seats) {
            if (!promoCode.isEmpty() && promoCode.equalsIgnoreCase(seat.getSeatNumber())) {
                total = total.add(BigDecimal.ONE);
                continue;
            }
            JsonNode tier = tierByRow == null || seat.getRow() == null
                    ? null : tierByRow.get(seat.getRow().toUpperCase(Locale.ROOT));
            total = total.add(tier == null
                    ? BigDecimal.valueOf(fallbackPrice)
                    : tier.path("price").decimalValue());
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
