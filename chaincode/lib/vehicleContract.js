'use strict';
// Adapted from fabric-samples/asset-transfer-basic (chaincode-javascript)
const { Contract } = require('fabric-contract-api');
const stringify = require('json-stringify-deterministic');
const sortKeysRecursive = require('sort-keys-recursive');

const GARAGES = 'Org1MSP';   // authorized garages
const AUTHORITY = 'Org2MSP'; // registration authority + insurers

class VehicleContract extends Contract {

    _requireOrg(ctx, mspId) {
        const caller = ctx.clientIdentity.getMSPID();
        if (caller !== mspId) {
            throw new Error(`Access denied: only ${mspId} can do this (caller is ${caller})`);
        }
    }

    _toKm(value) {
        const km = Number(value);
        if (!Number.isInteger(km) || km < 0) {
            throw new Error(`Invalid mileage: ${value}`);
        }
        return km;
    }

    // Must be deterministic: every peer has to write the same bytes
    async _save(ctx, key, obj) {
        await ctx.stub.putState(key, Buffer.from(stringify(sortKeysRecursive(obj))));
    }

    async _get(ctx, vin) {
        const data = await ctx.stub.getState(vin);
        if (!data || data.length === 0) {
            throw new Error(`Vehicle ${vin} does not exist`);
        }
        return JSON.parse(data.toString());
    }

    _requireNotWrittenOff(vehicle) {
        if (vehicle.status === 'WRITTEN_OFF') {
            throw new Error(`Vehicle ${vehicle.vin} is WRITTEN_OFF (final state)`);
        }
    }

    // ---------- CREATE ----------
    async RegisterVehicle(ctx, vin, odometerKm, ownerHash) {
        this._requireOrg(ctx, AUTHORITY);
        const data = await ctx.stub.getState(vin);
        if (data && data.length > 0) {
            throw new Error(`Vehicle ${vin} already exists`);
        }
        const vehicle = {
            vin, odometerKm: this._toKm(odometerKm), ownerHash,
            status: 'REGISTERED', lastService: null,
        };
        await this._save(ctx, vin, vehicle);
        return JSON.stringify(vehicle);
    }

    // ---------- READ ----------
    async ReadVehicle(ctx, vin) {
        return JSON.stringify(await this._get(ctx, vin));
    }

    // ---------- UPDATE: a garage records a service ----------
    async AddServiceRecord(ctx, vin, km, garageId) {
        this._requireOrg(ctx, GARAGES);
        const vehicle = await this._get(ctx, vin);
        this._requireNotWrittenOff(vehicle);

        const newKm = this._toKm(km);
        // BUSINESS RULE: mileage may never decrease
        if (newKm < vehicle.odometerKm) {
            throw new Error(`Odometer fraud rejected: ${newKm} km is lower than ${vehicle.odometerKm} km`);
        }

        // Transaction timestamp is identical on all peers (new Date() would not be)
        const seconds = Number(ctx.stub.getTxTimestamp().seconds.toString());
        const record = { vin, km: newKm, date: new Date(seconds * 1000).toISOString(), garageId };
        await this._save(ctx, ctx.stub.createCompositeKey('service', [vin, ctx.stub.getTxID()]), record);

        vehicle.odometerKm = newKm;
        vehicle.status = 'IN_SERVICE';
        vehicle.lastService = record;
        await this._save(ctx, vin, vehicle);
        return JSON.stringify(vehicle);
    }

    async SellVehicle(ctx, vin, newOwnerHash) {
        this._requireOrg(ctx, AUTHORITY);
        const vehicle = await this._get(ctx, vin);
        this._requireNotWrittenOff(vehicle);
        if (vehicle.status !== 'IN_SERVICE') {
            throw new Error(`Only an IN_SERVICE vehicle can be sold (status is ${vehicle.status})`);
        }
        vehicle.ownerHash = newOwnerHash;
        vehicle.status = 'SOLD';
        await this._save(ctx, vin, vehicle);
        return JSON.stringify(vehicle);
    }

    async MarkWrittenOff(ctx, vin) {
        this._requireOrg(ctx, AUTHORITY);
        const vehicle = await this._get(ctx, vin);
        this._requireNotWrittenOff(vehicle);
        vehicle.status = 'WRITTEN_OFF';
        await this._save(ctx, vin, vehicle);
        return JSON.stringify(vehicle);
    }

    // ---------- HISTORY ----------
    async GetHistory(ctx, vin) {
        const iterator = await ctx.stub.getHistoryForKey(vin);
        const history = [];
        let res = await iterator.next();
        while (!res.done) {
            history.push({
                txId: res.value.txId,
                value: res.value.isDelete ? null : JSON.parse(res.value.value.toString()),
            });
            res = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(history);
    }
}

module.exports = VehicleContract;
