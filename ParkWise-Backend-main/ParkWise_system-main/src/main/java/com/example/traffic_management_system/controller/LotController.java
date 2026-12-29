package com.example.traffic_management_system.controller;
import com.example.traffic_management_system.Dto.BulkParkingLotRequest;
import org.springframework.http.ResponseEntity;
import com.example.traffic_management_system.entity.ParkingLot;
import com.example.traffic_management_system.entity.ParkingSlot;
import com.example.traffic_management_system.respository.ParkingLotRepo;
import com.example.traffic_management_system.service.ParkingLotService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequestMapping("/parkinglots")
@RestController
public class LotController {
    private final ParkingLotService lotService;
    public LotController(ParkingLotService lotService)
    {
        this.lotService=lotService;
    }
    @PostMapping
    public ParkingLot createParkingLot(@RequestBody ParkingLot lot)
    {
        return lotService.createParkingLot(
                lot.getLocation(),
                lot.getParkingLotName(),
                lot.getTotalSlots(),
                lot.getTotalFloors(),
                lot.getPricePerHour(),
                lot.getOpenTime(),
                lot.getCloseTime(),
                lot.isActive()
        );
    }
    @PostMapping("/bulk-generate")
    public ResponseEntity<?> bulkGenerateParkingLots(
            @RequestBody BulkParkingLotRequest request
    ) {
        return ResponseEntity.ok(
                lotService.bulkGenerateParkingLots(request)
        );
    }
    @PutMapping("/{id}")
    public ParkingLot updateParkingLot(@PathVariable Long id,
                                       @RequestBody ParkingLot lot)
    {
        return lotService.updateParkingLot(id,lot);
    }
    @GetMapping("/{id}")
    public ParkingLot getLotById(@PathVariable Long id)
    {
        return lotService.getLotById(id);
    }
    @DeleteMapping("/{id}")
    public ParkingLot deleteLot(@PathVariable Long id)
    {
        return lotService.deleteLot(id);
    }
    @GetMapping
    public List<ParkingLot> getAllLots()
    {
        return lotService.getAllLots();
    }
}
