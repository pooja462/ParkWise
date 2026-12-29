import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getAllLots,
  updateLot,
  deleteLot,
  bulkGenerateLots,
} from "../api/lotApi";

const createEmptyBulkLot = () => ({
  parkingLotName: "",
  location: "",
  pricePerHour: "30",
  openTime: "09:00",
  closeTime: "22:00",
  active: true,
  slotsPerFloor: ["10"],
});

const getErrorMessage = (error) => {
  const data = error?.response?.data;

  if (typeof data === "string") return data;
  if (data?.message) return data.message;

  return error?.message || "Something went wrong";
};

function ManageLots() {
  const navigate = useNavigate();

  const [lots, setLots] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [bulkLots, setBulkLots] = useState([
    createEmptyBulkLot(),
  ]);

  const fetchLots = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllLots();

      setLots(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLots();
  }, []);

  const filteredLots = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return lots;

    return lots.filter((lot) => {
      const name = lot.parkingLotName?.toLowerCase() || "";
      const location = lot.location?.toLowerCase() || "";

      return name.includes(value) || location.includes(value);
    });
  }, [lots, search]);

  // ---------------- EDIT PARKING LOT ----------------

  const handleEdit = async (lot) => {
    const updatedName = window.prompt(
      "Enter parking lot name:",
      lot.parkingLotName || ""
    );

    if (updatedName === null || !updatedName.trim()) return;

    const updatedLocation = window.prompt(
      "Enter location:",
      lot.location || ""
    );

    if (updatedLocation === null || !updatedLocation.trim()) return;

    const updatedPrice = window.prompt(
      "Enter price per hour:",
      lot.pricePerHour
    );

    if (
      updatedPrice === null ||
      updatedPrice.trim() === "" ||
      !Number.isFinite(Number(updatedPrice)) ||
      Number(updatedPrice) < 0
    ) {
      setError("Please enter a valid price.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await updateLot(lot.parkingLotId, {
        parkingLotName: updatedName.trim(),
        location: updatedLocation.trim(),
        totalSlots: lot.totalSlots,
        totalFloors: lot.totalFloors,
        pricePerHour: Number(updatedPrice),
        openTime: lot.openTime,
        closeTime: lot.closeTime,
        active: lot.active ?? lot.isActive,
      });

      setSuccess("Parking lot updated successfully.");

      await fetchLots();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // ---------------- DELETE PARKING LOT ----------------

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this parking lot?"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await deleteLot(id);

      setSuccess("Parking lot deleted successfully.");

      await fetchLots();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // ---------------- BULK GENERATION ----------------

  const updateBulkLot = (index, field, value) => {
    setBulkLots((previous) =>
      previous.map((lot, i) =>
        i === index ? { ...lot, [field]: value } : lot
      )
    );
  };

  const addBulkLot = () => {
    setBulkLots((previous) => [
      ...previous,
      createEmptyBulkLot(),
    ]);
  };

  const removeBulkLot = (index) => {
    setBulkLots((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const changeFloorCount = (index, floorCount) => {
    const count = Number(floorCount);

    if (!Number.isInteger(count) || count < 1 || count > 20) {
      return;
    }

    setBulkLots((previous) =>
      previous.map((lot, i) => {
        if (i !== index) return lot;

        const updatedSlots = Array.from(
          { length: count },
          (_, floorIndex) =>
            lot.slotsPerFloor[floorIndex] ?? "10"
        );

        return {
          ...lot,
          slotsPerFloor: updatedSlots,
        };
      })
    );
  };

  const changeFloorSlots = (lotIndex, floorIndex, value) => {
    setBulkLots((previous) =>
      previous.map((lot, i) => {
        if (i !== lotIndex) return lot;

        const updatedSlots = [...lot.slotsPerFloor];
        updatedSlots[floorIndex] = value;

        return {
          ...lot,
          slotsPerFloor: updatedSlots,
        };
      })
    );
  };

  const validateBulkLots = () => {
    if (bulkLots.length === 0) {
      return "Please add at least one parking lot.";
    }

    for (let i = 0; i < bulkLots.length; i++) {
      const lot = bulkLots[i];

      if (!lot.parkingLotName.trim()) {
        return `Parking Lot ${i + 1}: Name is required.`;
      }

      if (!lot.location.trim()) {
        return `Parking Lot ${i + 1}: Location is required.`;
      }

      if (
        lot.pricePerHour === "" ||
        !Number.isFinite(Number(lot.pricePerHour)) ||
        Number(lot.pricePerHour) < 0
      ) {
        return `Parking Lot ${i + 1}: Enter a valid price.`;
      }

      if (!lot.openTime || !lot.closeTime) {
        return `Parking Lot ${i + 1}: Opening and closing times are required.`;
      }

      if (lot.openTime >= lot.closeTime) {
        return `Parking Lot ${i + 1}: Opening time must be before closing time.`;
      }

      if (
        lot.slotsPerFloor.length === 0 ||
        lot.slotsPerFloor.some(
          (slots) =>
            slots === "" ||
            !Number.isInteger(Number(slots)) ||
            Number(slots) <= 0
        )
      ) {
        return `Parking Lot ${i + 1}: Every floor must have at least one slot.`;
      }
    }

    return "";
  };

  const handleBulkGenerate = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validateBulkLots();

    if (validationError) {
      setError(validationError);
      return;
    }

    const confirmed = window.confirm(
      `Generate ${bulkLots.length} parking lot(s) with all their floors and slots?`
    );

    if (!confirmed) return;

    const payload = {
      lots: bulkLots.map((lot) => ({
        parkingLotName: lot.parkingLotName.trim(),
        location: lot.location.trim(),
        pricePerHour: Number(lot.pricePerHour),
        openTime: `${lot.openTime}:00`,
        closeTime: `${lot.closeTime}:00`,
        active: Boolean(lot.active),
        slotsPerFloor: lot.slotsPerFloor.map(Number),
      })),
    };

    try {
      setBulkLoading(true);

      await bulkGenerateLots(payload);

      setSuccess(
        `${bulkLots.length} parking lot(s) generated successfully.`
      );

      setBulkLots([createEmptyBulkLot()]);

      await fetchLots();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBulkLoading(false);
    }
  };

  const totalBulkSlots = bulkLots.reduce(
    (total, lot) =>
      total +
      lot.slotsPerFloor.reduce(
        (sum, slots) => sum + (Number(slots) || 0),
        0
      ),
    0
  );

  return (
    <div className="admin-page">

      {/* HEADER */}

      <div className="page-header">
        <div>
          <p className="eyebrow">ADMIN PANEL</p>
          <h1>Manage Parking Lots</h1>
          <p className="page-subtitle">
            Generate and manage all parking locations.
          </p>
        </div>

        <button
          className="secondary-btn"
          onClick={() => navigate("/admin")}
        >
          ← Dashboard
        </button>
      </div>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      {success && (
        <div className="alert alert-success">{success}</div>
      )}

      {/* BULK GENERATION */}

      <section className="admin-card form-card">
        <div className="section-title">
          <div>
            <h2>Bulk Generate Parking Lots</h2>
            <p>
              Add multiple parking lots and define slots on each floor.
            </p>
          </div>
        </div>

        <form onSubmit={handleBulkGenerate}>
          {bulkLots.map((lot, lotIndex) => (
            <div
              className="admin-card"
              key={lotIndex}
              style={{ marginBottom: "20px", padding: "20px" }}
            >
              <div className="section-title">
                <h3>Parking Lot {lotIndex + 1}</h3>

                {bulkLots.length > 1 && (
                  <button
                    type="button"
                    className="danger-btn small-btn"
                    onClick={() => removeBulkLot(lotIndex)}
                  >
                    Remove Lot
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label>Parking Lot Name</label>
                  <input
                    type="text"
                    value={lot.parkingLotName}
                    onChange={(e) =>
                      updateBulkLot(
                        lotIndex,
                        "parkingLotName",
                        e.target.value
                      )
                    }
                    placeholder="e.g. City Mall Parking"
                  />
                </div>

                <div className="form-field">
                  <label>Location</label>
                  <input
                    type="text"
                    value={lot.location}
                    onChange={(e) =>
                      updateBulkLot(
                        lotIndex,
                        "location",
                        e.target.value
                      )
                    }
                    placeholder="e.g. Kanpur"
                  />
                </div>

                <div className="form-field">
                  <label>Price Per Hour (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={lot.pricePerHour}
                    onChange={(e) =>
                      updateBulkLot(
                        lotIndex,
                        "pricePerHour",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Open Time</label>
                  <input
                    type="time"
                    value={lot.openTime}
                    onChange={(e) =>
                      updateBulkLot(
                        lotIndex,
                        "openTime",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Close Time</label>
                  <input
                    type="time"
                    value={lot.closeTime}
                    onChange={(e) =>
                      updateBulkLot(
                        lotIndex,
                        "closeTime",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-field checkbox-field">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={lot.active}
                      onChange={(e) =>
                        updateBulkLot(
                          lotIndex,
                          "active",
                          e.target.checked
                        )
                      }
                    />
                    <span>Parking lot is active</span>
                  </label>
                </div>

                <div className="form-field">
                  <label>Number of Floors</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={lot.slotsPerFloor.length}
                    onChange={(e) =>
                      changeFloorCount(lotIndex, e.target.value)
                    }
                  />
                </div>
              </div>

              <div style={{ marginTop: "20px" }}>
                <h4>Slots on Each Floor</h4>

                <div className="form-grid">
                  {lot.slotsPerFloor.map((slots, floorIndex) => (
                    <div className="form-field" key={floorIndex}>
                      <label>
                        Floor {floorIndex + 1} - Number of Slots
                      </label>

                      <input
                        type="number"
                        min="1"
                        value={slots}
                        onChange={(e) =>
                          changeFloorSlots(
                            lotIndex,
                            floorIndex,
                            e.target.value
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <p style={{ marginTop: "12px" }}>
                Total slots in this lot:{" "}
                <strong>
                  {lot.slotsPerFloor.reduce(
                    (sum, slots) => sum + (Number(slots) || 0),
                    0
                  )}
                </strong>
              </p>
            </div>
          ))}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={addBulkLot}
              disabled={bulkLoading}
            >
              + Add Another Parking Lot
            </button>

            <button
              type="submit"
              className="primary-btn"
              disabled={bulkLoading}
            >
              {bulkLoading
                ? "Generating..."
                : `Generate ${bulkLots.length} Lot(s)`}
            </button>
          </div>

          <p style={{ marginTop: "12px" }}>
            Total lots: <strong>{bulkLots.length}</strong>
            {" | "}
            Total slots to generate: <strong>{totalBulkSlots}</strong>
          </p>

          <small>
            All newly generated parking slots will have FREE status.
          </small>
        </form>
      </section>

      {/* ALL PARKING LOTS */}

      <section className="content-section">
        <div className="section-heading-row">
          <div>
            <h2>All Parking Lots</h2>
            <p>{filteredLots.length} parking lot(s) found.</p>
          </div>

          <div className="search-box">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search lot name or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading && lots.length === 0 ? (
          <div className="empty-state">
            Loading parking lots...
          </div>
        ) : filteredLots.length === 0 ? (
          <div className="empty-state">
            No parking lots found.
          </div>
        ) : (
          <div className="lot-grid">
            {filteredLots.map((lot) => {
              const active = lot.active ?? lot.isActive;

              return (
                <article
                  className="parking-card"
                  key={lot.parkingLotId}
                >
                  <div className="card-top">
                    <div>
                      <p className="card-label">PARKING LOT</p>
                      <h3>{lot.parkingLotName}</h3>
                    </div>

                    <span
                      className={`status-badge ${
                        active
                          ? "status-active"
                          : "status-inactive"
                      }`}
                    >
                      {active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>

                  <p className="location-text">
                    📍 {lot.location}
                  </p>

                  <div className="details-grid">
                    <div>
                      <span>Slots</span>
                      <strong>{lot.totalSlots}</strong>
                    </div>

                    <div>
                      <span>Floors</span>
                      <strong>{lot.totalFloors}</strong>
                    </div>

                    <div>
                      <span>Price / Hour</span>
                      <strong>₹{lot.pricePerHour}</strong>
                    </div>

                    <div>
                      <span>Timing</span>
                      <strong>
                        {lot.openTime} - {lot.closeTime}
                      </strong>
                    </div>
                  </div>

                  <div className="card-actions">
                    <button
                      className="secondary-btn small-btn"
                      onClick={() => handleEdit(lot)}
                    >
                      Edit
                    </button>

                    <button
                      className="danger-btn small-btn"
                      onClick={() =>
                        handleDelete(lot.parkingLotId)
                      }
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default ManageLots;
