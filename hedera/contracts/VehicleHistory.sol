// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract VehicleHistory is AccessControl {
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");
    bytes32 public constant GARAGE_ROLE = keccak256("GARAGE_ROLE");
    bytes32 public constant INSURER_ROLE = keccak256("INSURER_ROLE");

    enum Status { NONE, REGISTERED, IN_SERVICE, SOLD, WRITTEN_OFF }

    struct Vehicle { uint256 odometerKm; bytes32 ownerHash; Status status; }
    struct ServiceRecord { uint256 km; uint256 date; string garageId; }

    mapping(string => Vehicle) private vehicles;
    mapping(string => ServiceRecord[]) private records;

    event VehicleRegistered(string vin, uint256 km);
    event ServiceAdded(string vin, uint256 km, string garageId);
    event VehicleSold(string vin, bytes32 newOwnerHash);
    event VehicleWrittenOff(string vin);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    modifier usable(string memory vin) {
        require(vehicles[vin].status != Status.NONE, "Vehicle does not exist");
        require(vehicles[vin].status != Status.WRITTEN_OFF, "Vehicle is written off");
        _;
    }

    function registerVehicle(string calldata vin, uint256 km, bytes32 ownerHash)
        external onlyRole(REGISTRAR_ROLE)
    {
        require(vehicles[vin].status == Status.NONE, "Vehicle already exists");
        vehicles[vin] = Vehicle(km, ownerHash, Status.REGISTERED);
        emit VehicleRegistered(vin, km);
    }

    function addServiceRecord(string calldata vin, uint256 km, string calldata garageId)
        external onlyRole(GARAGE_ROLE) usable(vin)
    {
        require(km >= vehicles[vin].odometerKm, "Odometer fraud: mileage decreased");
        vehicles[vin].odometerKm = km;
        vehicles[vin].status = Status.IN_SERVICE;
        records[vin].push(ServiceRecord(km, block.timestamp, garageId));
        emit ServiceAdded(vin, km, garageId);
    }

    function sellVehicle(string calldata vin, bytes32 newOwnerHash)
        external onlyRole(REGISTRAR_ROLE) usable(vin)
    {
        require(vehicles[vin].status == Status.IN_SERVICE, "Not in service");
        vehicles[vin].ownerHash = newOwnerHash;
        vehicles[vin].status = Status.SOLD;
        emit VehicleSold(vin, newOwnerHash);
    }

    function markWrittenOff(string calldata vin) external onlyRole(INSURER_ROLE) usable(vin) {
        vehicles[vin].status = Status.WRITTEN_OFF;
        emit VehicleWrittenOff(vin);
    }

    function getVehicle(string calldata vin) external view returns (Vehicle memory) {
        return vehicles[vin];
    }

    function getHistory(string calldata vin) external view returns (ServiceRecord[] memory) {
        return records[vin];
    }
}
