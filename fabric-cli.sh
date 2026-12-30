# Usage (from the project folder):  source fabric-cli.sh
#   org 2 ; invoke RegisterVehicle VIN001 10000 ownerhash1
#   org 1 ; invoke AddServiceRecord VIN001 15000 GARAGE-01
#   query ReadVehicle VIN001 ; query GetHistory VIN001
TN="${TEST_NETWORK:-$HOME/fabric-samples/test-network}"
export PATH="$TN/../bin:$PATH" FABRIC_CFG_PATH="$TN/../config/" CORE_PEER_TLS_ENABLED=true
ORGS="$TN/organizations/peerOrganizations"
CA1="$ORGS/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
CA2="$ORGS/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"
ORDERER_CA="$TN/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"

org() {
  export CORE_PEER_LOCALMSPID="Org$1MSP"
  export CORE_PEER_MSPCONFIGPATH="$ORGS/org$1.example.com/users/Admin@org$1.example.com/msp"
  if [ "$1" = 1 ]; then export CORE_PEER_ADDRESS=localhost:7051 CORE_PEER_TLS_ROOTCERT_FILE="$CA1"
  else export CORE_PEER_ADDRESS=localhost:9051 CORE_PEER_TLS_ROOTCERT_FILE="$CA2"; fi
}
_json() { local f="$1"; shift; local a=""; for x in "$@"; do a="$a,\"$x\""; done; echo "{\"function\":\"$f\",\"Args\":[${a#,}]}"; }
invoke() {
  peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile "$ORDERER_CA" \
    -C mychannel -n vehicle --peerAddresses localhost:7051 --tlsRootCertFiles "$CA1" \
    --peerAddresses localhost:9051 --tlsRootCertFiles "$CA2" --waitForEvent -c "$(_json "$@")"
}
query() { peer chaincode query -C mychannel -n vehicle -c "$(_json "$@")"; }
org 1
