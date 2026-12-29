package com.example.traffic_management_system.service;

import com.example.traffic_management_system.entity.BookingStatus;
import com.example.traffic_management_system.entity.ParkingLot;
import com.example.traffic_management_system.respository.ParkingLotRepo;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.util.List;

//new
import com.example.traffic_management_system.Dto.BulkParkingLotRequest;
import com.example.traffic_management_system.entity.ParkingSlot;
import com.example.traffic_management_system.entity.SlotStatus;
import com.example.traffic_management_system.respository.ParkingSlotRepo;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import com.example.traffic_management_system.respository.BookingRepository;

@Service
public class ParkingLotService {

    private final ParkingLotRepo parkingLotRepo;
    private final ParkingSlotRepo parkingSlotRepo;
    private final BookingRepository bookingRepository;
    public ParkingLotService(ParkingLotRepo parkingLotRepo,ParkingSlotRepo parkingSlotRepo,BookingRepository bookingRepository) {
        this.parkingLotRepo = parkingLotRepo;
        this.parkingSlotRepo = parkingSlotRepo;
        this.bookingRepository = bookingRepository;
    }

    public ParkingLot createParkingLot(
            String location,
            String name,
            Long totalSlots,
            Integer totalFloors,
            Long pricePerHour,
            LocalTime openTime,
            LocalTime closeTime,
            boolean isActive
    ) {

        validateParkingLot(
                location,
                name,
                totalSlots,
                totalFloors,
                pricePerHour,
                openTime,
                closeTime
        );

        ParkingLot parkingLot = new ParkingLot();

        parkingLot.setParkingLotName(name.trim());
        parkingLot.setLocation(location.trim());
        parkingLot.setTotalSlots(totalSlots);
        parkingLot.setTotalFloors(totalFloors);
        parkingLot.setPricePerHour(pricePerHour);
        parkingLot.setOpenTime(openTime);
        parkingLot.setCloseTime(closeTime);
        parkingLot.setActive(isActive);

        return parkingLotRepo.save(parkingLot);
    }
    @Transactional
    public List<ParkingLot> bulkGenerateParkingLots(
            BulkParkingLotRequest request
    ) {
        if (request == null || request.getLots() == null
                || request.getLots().isEmpty()) {
            throw new RuntimeException("At least one parking lot is required");
        }

        List<ParkingLot> createdLots = new ArrayList<>();

        for (BulkParkingLotRequest.LotRequest lotRequest : request.getLots()) {

            if (lotRequest.getSlotsPerFloor() == null
                    || lotRequest.getSlotsPerFloor().isEmpty()) {
                throw new RuntimeException("Floor slot details are required");
            }

            int totalFloors = lotRequest.getSlotsPerFloor().size();
            long totalSlots = 0;

            for (Integer slots : lotRequest.getSlotsPerFloor()) {
                if (slots == null || slots <= 0) {
                    throw new RuntimeException("Each floor must have at least one slot");
                }
                totalSlots += slots;
            }

            ParkingLot lot = new ParkingLot();
            lot.setParkingLotName(lotRequest.getParkingLotName());
            lot.setLocation(lotRequest.getLocation());
            lot.setTotalFloors(totalFloors);
            lot.setTotalSlots(totalSlots);
            lot.setPricePerHour(lotRequest.getPricePerHour());
            lot.setOpenTime(lotRequest.getOpenTime());
            lot.setCloseTime(lotRequest.getCloseTime());
            lot.setActive(lotRequest.isActive());
            lot.setArchived(false);
            lot.setPendingDelete(false);

            // Existing validation method reuse karo
            validateParkingLot(
                    lot.getLocation(),
                    lot.getParkingLotName(),
                    lot.getTotalSlots(),
                    lot.getTotalFloors(),
                    lot.getPricePerHour(),
                    lot.getOpenTime(),
                    lot.getCloseTime()
            );

            lot = parkingLotRepo.save(lot);

            List<ParkingSlot> slotsToSave = new ArrayList<>();

            for (int floor = 0; floor < totalFloors; floor++) {
                int slotsOnFloor = lotRequest.getSlotsPerFloor().get(floor);

                for (int slotNumber = 1; slotNumber <= slotsOnFloor; slotNumber++) {
                    ParkingSlot slot = new ParkingSlot();
                    slot.setSlotNumber(slotNumber);
                    slot.setFloor(floor);
                    slot.setSlotStatus(SlotStatus.FREE);
                    slot.setParkingLot(lot);

                    slotsToSave.add(slot);
                }
            }

            parkingSlotRepo.saveAll(slotsToSave);
            createdLots.add(lot);
        }

        return createdLots;
    }
    public ParkingLot updateParkingLot(
            Long parkingLotId,
            ParkingLot updatedLot
    ) {

        ParkingLot existingLot = parkingLotRepo.findById(parkingLotId)
                .orElseThrow(() ->
                        new RuntimeException("Parking lot not found"));

        validateParkingLot(
                updatedLot.getLocation(),
                updatedLot.getParkingLotName(),
                updatedLot.getTotalSlots(),
                updatedLot.getTotalFloors(),
                updatedLot.getPricePerHour(),
                updatedLot.getOpenTime(),
                updatedLot.getCloseTime()
        );
        if (existingLot.isArchived() || existingLot.isPendingDelete()) {
            throw new RuntimeException(
                    "Archived or pending-delete parking lot cannot be edited"
            );
        }
        existingLot.setParkingLotName(
                updatedLot.getParkingLotName().trim()
        );

        existingLot.setLocation(
                updatedLot.getLocation().trim()
        );

        existingLot.setTotalSlots(
                updatedLot.getTotalSlots()
        );

        existingLot.setPricePerHour(
                updatedLot.getPricePerHour()
        );

        existingLot.setOpenTime(
                updatedLot.getOpenTime()
        );

        existingLot.setCloseTime(
                updatedLot.getCloseTime()
        );
        existingLot.setTotalFloors(
                updatedLot.getTotalFloors()
        );
        existingLot.setActive(
                updatedLot.isActive()
        );

        return parkingLotRepo.save(existingLot);
    }

    public ParkingLot getLotById(Long parkingLotId) {

        return parkingLotRepo.findById(parkingLotId)
                .orElseThrow(() ->
                        new RuntimeException("Parking lot not found"));
    }

    public List<ParkingLot> getAllLots() {
        return parkingLotRepo.findAll()
                .stream()
                .filter(lot -> !lot.isArchived())
                .toList();
    }
    @Transactional
    public ParkingLot deleteLot(Long parkingLotId) {

        ParkingLot parkingLot = parkingLotRepo.findById(parkingLotId)
                .orElseThrow(() ->
                        new RuntimeException("Parking lot not found"));

        Long lotId = parkingLot.getParkingLotId();

        // Check whether this lot has any booking history
        boolean hasBookingHistory = !bookingRepository
                .findByParkingSlotParkingLotParkingLotId(lotId)
                .isEmpty();

        // No booking history: permanently delete slots and lot
        if (!hasBookingHistory) {
            parkingSlotRepo.deleteByParkingLotParkingLotId(lotId);
            parkingLotRepo.delete(parkingLot);
            return parkingLot;
        }

        // Booking history exists: stop new bookings
        parkingLot.setActive(false);
        parkingLot.setPendingDelete(true);

        boolean hasBooked = bookingRepository
                .existsByParkingSlotParkingLotParkingLotIdAndStatus(
                        lotId, BookingStatus.BOOKED);

        boolean hasCheckedIn = bookingRepository
                .existsByParkingSlotParkingLotParkingLotIdAndStatus(
                        lotId, BookingStatus.CHECKED_IN);

        // No active bookings: archive immediately
        if (!hasBooked && !hasCheckedIn) {
            parkingLot.setArchived(true);
            parkingLot.setPendingDelete(false);
        }

        return parkingLotRepo.save(parkingLot);
    }

    private void validateParkingLot(
            String location,
            String name,
            Long totalSlots,
            Integer totalFloors,
            Long pricePerHour,
            LocalTime openTime,
            LocalTime closeTime
    ) {

        if (name == null || name.isBlank()) {
            throw new RuntimeException(
                    "Parking lot name cannot be empty"
            );
        }

        if (location == null || location.isBlank()) {
            throw new RuntimeException(
                    "Location cannot be empty"
            );
        }

        if (totalSlots == null || totalSlots <= 0) {
            throw new RuntimeException(
                    "Total slots must be greater than 0"
            );
        }

        // NEW
        if (totalFloors == null || totalFloors <= 0) {
            throw new RuntimeException(
                    "Total floors must be greater than 0"
            );
        }

        if (pricePerHour == null || pricePerHour < 0) {
            throw new RuntimeException(
                    "Price per hour cannot be negative"
            );
        }

        if (openTime == null) {
            throw new RuntimeException(
                    "Open time is required"
            );
        }

        if (closeTime == null) {
            throw new RuntimeException(
                    "Close time is required"
            );
        }

        if (!openTime.isBefore(closeTime)) {
            throw new RuntimeException(
                    "Open time must be before close time"
            );
        }
    }
}
