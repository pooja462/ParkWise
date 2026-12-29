
package com.example.traffic_management_system.Dto;

import java.time.LocalTime;
import java.util.List;

public class BulkParkingLotRequest {

    private List<LotRequest> lots;

    public List<LotRequest> getLots() {
        return lots;
    }

    public void setLots(List<LotRequest> lots) {
        this.lots = lots;
    }

    public static class LotRequest {

        private String parkingLotName;
        private String location;
        private Long pricePerHour;
        private LocalTime openTime;
        private LocalTime closeTime;
        private boolean active;
        private List<Integer> slotsPerFloor;

        public String getParkingLotName() {
            return parkingLotName;
        }

        public void setParkingLotName(String parkingLotName) {
            this.parkingLotName = parkingLotName;
        }

        public String getLocation() {
            return location;
        }

        public void setLocation(String location) {
            this.location = location;
        }

        public Long getPricePerHour() {
            return pricePerHour;
        }

        public void setPricePerHour(Long pricePerHour) {
            this.pricePerHour = pricePerHour;
        }

        public LocalTime getOpenTime() {
            return openTime;
        }

        public void setOpenTime(LocalTime openTime) {
            this.openTime = openTime;
        }

        public LocalTime getCloseTime() {
            return closeTime;
        }

        public void setCloseTime(LocalTime closeTime) {
            this.closeTime = closeTime;
        }

        public boolean isActive() {
            return active;
        }

        public void setActive(boolean active) {
            this.active = active;
        }

        public List<Integer> getSlotsPerFloor() {
            return slotsPerFloor;
        }

        public void setSlotsPerFloor(List<Integer> slotsPerFloor) {
            this.slotsPerFloor = slotsPerFloor;
        }
    }
}
