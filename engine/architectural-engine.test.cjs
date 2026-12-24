const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const window={};
vm.runInNewContext(fs.readFileSync('engine/plot-geometry.js','utf8'),{window,Math,Number,String,Object,Array});
vm.runInNewContext(fs.readFileSync('engine/room-standards.js','utf8'),{window,Math,Number,String,Object,Array});
vm.runInNewContext(fs.readFileSync('engine/architectural-engine.js','utf8'),{window,Math,Number,String,Object,Array});
const api=window.TukangKitArchitecturalEngine;
assert.ok(api);
assert.equal(api.version,'1.10.5');
assert.equal(window.TukangKitRoomStandards.version,'0.1.0');
const standardKitchen=window.TukangKitRoomStandards.get('Dapur');
const undersizedKitchen=api.analyze({rooms:[{id:'k',name:'Dapur',x:0,y:0,w:1.8,h:2.1}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.ok(undersizedKitchen.warnings.some(x=>x.code==='ROOM_AREA_REVIEW'),'architectural checks must use the shared kitchen target area');
assert.equal(standardKitchen.area,5,'generator and architectural review must share the same kitchen area target');
assert.equal(standardKitchen.minH,2.4,'generator and architectural review must share the same kitchen minimum dimensions');
const missingDoorHeight=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},wallHeight:3,doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0}],windows:[]});
assert.equal(missingDoorHeight.doorReview[0].heightProvided,false);
assert.ok(missingDoorHeight.warnings.some(x=>x.code==='DOOR_HEIGHT_NOT_PROVIDED'),'missing door height must be explicit');
const excessiveOpeningHeight=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},wallHeight:3,doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0,height:3.2}],windows:[{room:'Ruang keluarga',side:'front',x:1.5,y:0,width:1,sill:.8,head:3.1}]});
assert.ok(excessiveOpeningHeight.warnings.some(x=>x.code==='DOOR_HEIGHT_REVIEW'),'door height above input wall height must be flagged');
assert.ok(excessiveOpeningHeight.warnings.some(x=>x.code==='WINDOW_VERTICAL_REVIEW'),'window head above input wall height must be flagged');
const duplicateNames=api.analyze({rooms:[{id:'a',name:'Kamar tidur',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Kamar tidur',main:true,width:.9,wallLength:3,x:1.5,y:0}],windows:[]});
assert.equal(duplicateNames.checks.roomConnectivity,false,'duplicate room names must not produce trusted circulation connectivity');
assert.ok(duplicateNames.errors.some(x=>x.code==='DUPLICATE_ROOM_NAME'));
assert.deepEqual(Array.from(duplicateNames.roomConnectivity.duplicateRoomNames),['Kamar tidur']);
const valid=api.analyze({rooms:[{id:'r1',name:'Kamar tidur',x:0,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(valid.checks.bounds,true);
assert.equal(valid.checks.overlap,true);
assert.equal(valid.checks.geometry,true);
assert.equal(valid.checks.roomDimensions,true);
assert.equal(valid.checks.circulation,'review-required');
assert.equal(valid.checks.roomConnectivity,false);
assert.equal(valid.checks.accessPathStatus,'no-exterior-entry');
assert.equal(valid.checks.ventilation,'not-validated');
assert.equal(valid.checks.structure,'not-calculated');
const small=api.analyze({rooms:[{id:'r1',name:'Kamar tidur',x:0,y:0,w:1,h:2}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(small.checks.roomDimensions,false);
assert.equal(small.checks.roomDimensionStatus,'review-required');
assert.ok(small.checks.roomDimensionWarnings.length>0);
const narrowBedroom=api.analyze({rooms:[{id:'r1',name:'Kamar tidur',x:0,y:0,w:2,h:4}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(narrowBedroom.checks.roomDimensions,false,'bedroom width must be reviewed even when total area is adequate');
assert.ok(narrowBedroom.warnings.some(x=>x.code==='ROOM_DIMENSION_REVIEW'));
const overlap=api.analyze({rooms:[{id:'a',name:'Ruang tamu',x:0,y:0,w:3,h:3},{id:'b',name:'Dapur',x:2,y:2,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(overlap.checks.overlap,false);
assert.equal(overlap.checks.geometry,false);
const outside=api.analyze({rooms:[{id:'a',name:'Ruang tamu',x:7,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(outside.checks.bounds,false);
const connected=api.analyze({rooms:[{id:'l',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3},{id:'k',name:'Dapur',x:0,y:3,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0},{from:'Ruang keluarga',to:'Kamar tidur',width:.9,wallLength:3,x:3,y:1.5},{from:'Ruang keluarga',to:'Dapur',width:.85,wallLength:3,x:1.5,y:3}],windows:[]});
assert.equal(connected.checks.roomConnectivity,true);
assert.deepEqual(connected.roomConnectivity.unreachable,[]);
assert.equal(connected.roomConnectivity.entryCount,1);
assert.deepEqual(Array.from(connected.roomConnectivity.accessPaths['Kamar tidur'].rooms),['Ruang keluarga','Kamar tidur']);
assert.deepEqual(Array.from(connected.roomConnectivity.accessPaths['Kamar tidur'].doors),['door-1']);
assert.equal(connected.checks.accessPathStatus,'single-exterior-entry');
assert.equal(connected.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[0].doorWidthReview.minimumNominalWidth,.9,'each validated access route must report its narrowest nominal door width');
assert.equal(connected.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[0].doorWidthReview.clearWidth,'not-assessed','nominal door width must never be mislabeled as clear passage width');
assert.equal(connected.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[0].doorWidthReview.status,'nominal-width-screened');
const narrowAccessRoute=api.analyze({rooms:[
 {id:'l',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}
]},{plot:{w:8,h:8},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0},
 {from:'Ruang keluarga',to:'Kamar tidur',width:.7,wallLength:3,x:3,y:1.5}
],windows:[]});
const narrowRoute=narrowAccessRoute.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[0];
assert.equal(narrowRoute.doorWidthReview.minimumNominalWidth,.7);
assert.deepEqual(Array.from(narrowRoute.doorWidthReview.narrowDoorIds),['door-1']);
assert.ok(narrowAccessRoute.warnings.some(x=>x.code==='ACCESS_ROUTE_NARROW_DOOR'),'a narrow nominal door on a validated access route must be flagged');
const multipleEntryRoutes=api.analyze({rooms:[
 {id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}
]},{plot:{w:8,h:8},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.2,y:0},
 {from:'Luar',to:'Kamar tidur',main:true,width:.9,wallLength:3,x:4.8,y:0},
 {from:'Ruang keluarga',to:'Kamar tidur',width:.9,wallLength:3,x:3,y:1.5}
],windows:[]});
assert.equal(multipleEntryRoutes.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes.length,2,'a room reachable from two exterior entries must retain both independent access routes');
assert.deepEqual(Array.from(multipleEntryRoutes.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[0].rooms),['Kamar tidur'],'the shortest direct exterior route should be listed first');
assert.deepEqual(Array.from(multipleEntryRoutes.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[1].rooms),['Ruang keluarga','Kamar tidur'],'the alternate route through a valid internal door must also be retained');
assert.equal(multipleEntryRoutes.roomConnectivity.accessPaths['Kamar tidur'].entryRoutes[1].doors[0],'door-2');

const nearGap=api.analyze({rooms:[
 {id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'b',name:'Dapur',x:3.02,y:0,w:3,h:3}
]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(nearGap.adjacency.length,0,'a 20 mm gap is not a shared wall');
assert.equal(nearGap.functionalRelationships.find(x=>x.key==='kitchen-dining').status,'not-applicable');
const subMillimetre=api.analyze({rooms:[
 {id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'b',name:'Kamar tidur',x:3.0005,y:0,w:3,h:3}
]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(subMillimetre.adjacency.length,1,'coordinate noise up to 1 mm may be treated as a shared wall');
const corridorAccess=api.analyze({rooms:[
 {id:'entry',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'hall',name:'Koridor',x:3,y:0,w:1.2,h:3},
 {id:'bed',name:'Kamar tidur',x:4.2,y:0,w:3,h:3}
]},{plot:{w:8,h:8},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0},
 {from:'Ruang keluarga',to:'Koridor',width:.9,wallLength:3,x:3,y:1.5},
 {from:'Koridor',to:'Kamar tidur',width:.9,wallLength:3,x:4.2,y:1.5}
],windows:[]});
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics.length,1);
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics[0].status,'connected');
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics[0].reachable,true);
assert.deepEqual(Array.from(corridorAccess.roomConnectivity.corridorDiagnostics[0].connectedRooms),['Ruang keluarga','Kamar tidur']);
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics[0].geometry.widthM,1.2,'corridor width must be reported from the shorter room dimension');
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics[0].geometry.clearWidth,'not-assessed','room width must not be mislabeled as clear corridor width');
assert.equal(corridorAccess.roomConnectivity.corridorDiagnostics[0].circulationStatus,'through-route');
const reachableDeadEnd=api.analyze({rooms:[
 {id:'entry',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'hall',name:'Koridor',x:3,y:0,w:1,h:3}
]},{plot:{w:7,h:7},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0},
 {from:'Ruang keluarga',to:'Koridor',width:.9,wallLength:3,x:3,y:1.5}
],windows:[]});
assert.equal(reachableDeadEnd.roomConnectivity.corridorDiagnostics[0].deadEndCandidate,true,'a reachable corridor with one connected room must be flagged as a potential dead end');
assert.equal(reachableDeadEnd.roomConnectivity.corridorDiagnostics[0].circulationStatus,'potential-dead-end');
assert.ok(reachableDeadEnd.warnings.some(x=>x.code==='CORRIDOR_POTENTIAL_DEAD_END'));
const entryToCorridor=api.analyze({rooms:[
 {id:'hall',name:'Koridor',x:0,y:0,w:2,h:3},
 {id:'bed',name:'Kamar tidur',x:2,y:0,w:3,h:3}
]},{plot:{w:6,h:6},doors:[
 {from:'Luar',to:'Koridor',main:true,width:.9,wallLength:2,x:1,y:0},
 {from:'Koridor',to:'Kamar tidur',width:.9,wallLength:3,x:2,y:1.5}
],windows:[]});
assert.equal(entryToCorridor.roomConnectivity.corridorDiagnostics[0].deadEndCandidate,false,'a corridor with a direct exterior entry and one room connection is not a dead end');
assert.equal(entryToCorridor.roomConnectivity.corridorDiagnostics[0].circulationConnectionCount,2);
assert.equal(entryToCorridor.roomConnectivity.corridorDiagnostics[0].circulationStatus,'entry-and-room-link','one exterior entry plus one room connection must not be mislabeled as a multi-branch corridor');
const deadCorridor=api.analyze({rooms:[{id:'hall',name:'Koridor',x:0,y:0,w:2,h:3}]},{plot:{w:6,h:6},doors:[],windows:[]});
assert.equal(deadCorridor.roomConnectivity.corridorDiagnostics[0].status,'unreachable');
assert.ok(deadCorridor.warnings.some(x=>x.code==='CORRIDOR_UNREACHABLE'));

const invalidOpening=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:1,wallLength:1,x:1.5,y:1.5}],windows:[{room:'Ruang keluarga',side:'left',x:1.5,y:1,width:1}]});assert.ok(invalidOpening.warnings.some(x=>x.code==='DOOR_POSITION_REVIEW'));assert.ok(invalidOpening.warnings.some(x=>x.code==='WINDOW_POSITION_REVIEW'));
assert.equal(invalidOpening.checks.roomConnectivity,false,'an interior-point main door must not count as an exterior entrance');
const falseExteriorEntry=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:2,y:2,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:3.5,y:2}],windows:[]});
assert.equal(falseExteriorEntry.checks.roomConnectivity,true,'a door on an exposed building wall is a valid exterior entry even when the building is set back from the parcel boundary');
assert.equal(falseExteriorEntry.doorReview[0].exteriorWallValid,true);
assert.equal(falseExteriorEntry.doorReview[0].parcelBoundaryValid,false,'parcel boundary contact is diagnostic only, not a building-wall requirement');
const nearButInsetEntry=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:1,y:.03,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:2.5,y:.03}],windows:[]});
assert.equal(nearButInsetEntry.doorReview[0].exteriorWallValid,true,'an exposed wall inset 3cm from the parcel edge remains an exterior building wall');
assert.equal(nearButInsetEntry.checks.roomConnectivity,true);


const internalSourceMain=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Ruang keluarga',to:'Kamar tidur',main:true,width:.9,wallLength:3,x:4.5,y:0}],windows:[]});
assert.equal(internalSourceMain.checks.roomConnectivity,false,'a main-marked door sourced from another room must not count as an exterior entry');
assert.ok(internalSourceMain.warnings.some(x=>x.code==='MAIN_ENTRY_SOURCE_REVIEW'));
const wrongInternalDoor=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0},{from:'Ruang keluarga',to:'Kamar tidur',width:.9,wallLength:3,x:0,y:1.5}],windows:[]});
assert.equal(wrongInternalDoor.checks.roomConnectivity,false,'a door away from the actual shared wall must not connect rooms');
assert.ok(wrongInternalDoor.warnings.some(x=>x.code==='DOOR_NO_SHARED_WALL'));
const facadeWindow=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[{room:'Ruang keluarga',side:'right',x:3,y:1.5,width:1.2,sill:1,head:2.1}]});
assert.ok(facadeWindow.warnings.some(x=>x.code==='WINDOW_ON_PARTITION'),'a window on a shared wall must be flagged');
assert.equal(facadeWindow.windowReview[0].exteriorWallValid,false);
const exteriorWindow=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[],windows:[{room:'Ruang keluarga',side:'front',x:1.5,y:0,width:1.2,sill:1,head:2.1}]});
assert.equal(exteriorWindow.windowReview[0].exteriorWallValid,true);
assert.equal(exteriorWindow.windowReview[0].parcelBoundaryValid,true);
const internalWallWindow=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:2,y:2,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[{room:'Ruang keluarga',side:'front',x:3.5,y:2,width:1.2,sill:1,head:2.1}]});
assert.equal(internalWallWindow.windowReview[0].exteriorWallValid,true,'a window on an exposed building wall must be treated as a facade candidate even when the building is set back from the parcel edge');
const nearInsetWindow=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:1,y:.03,w:3,h:3}]},{plot:{w:8,h:8},doors:[],windows:[{room:'Ruang keluarga',side:'front',x:2.5,y:.03,width:1.2,sill:1,head:2.1}]});
assert.equal(nearInsetWindow.windowReview[0].exteriorWallValid,true,'a window on an exposed wall inset 3cm from the parcel edge remains a facade candidate');


assert.equal(exteriorWindow.windowReview[0].clearHeight,1.1);
const invalidVerticalWindow=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[],windows:[{room:'Ruang keluarga',side:'front',x:1.5,y:0,width:1.2,sill:2.1,head:1}]});
assert.ok(invalidVerticalWindow.warnings.some(x=>x.code==='WINDOW_VERTICAL_REVIEW'));
const edgeOpening=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:.9,x:.25,y:0}],windows:[]});
assert.ok(edgeOpening.warnings.some(x=>x.code==='DOOR_LENGTH_REVIEW'),'opening width must fit entirely inside the host wall, not just have its center on the wall');
const overlappingOpenings=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:1.2,wallLength:3,x:1.5,y:0}],windows:[{room:'Ruang keluarga',side:'front',x:1.8,y:0,width:1.2}]});
assert.ok(overlappingOpenings.warnings.some(x=>x.code==='OPENING_OVERLAP'),'door and window spans on the same wall must not overlap');
const internalDoorNoSelfOverlap=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Ruang keluarga',to:'Kamar tidur',width:.9,wallLength:3,x:3,y:1.5}],windows:[]});
assert.ok(!internalDoorNoSelfOverlap.warnings.some(x=>x.code==='OPENING_OVERLAP'),'the two room-side representations of one internal door must not overlap with themselves');
const narrowDoor=api.analyze({rooms:[{id:'l',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9},{from:'Ruang keluarga',to:'Kamar tidur',width:.68}],windows:[]});
assert.ok(narrowDoor.warnings.some(x=>x.code==='DOOR_WIDTH_REVIEW'));
const disconnected=api.analyze({rooms:[{id:'l',name:'Ruang keluarga',x:0,y:0,w:3,h:3},{id:'b',name:'Kamar tidur',x:3,y:0,w:3,h:3}]},{plot:{w:8,h:8},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:.9,wallLength:3,x:1.5,y:0}],windows:[]});
assert.equal(disconnected.checks.roomConnectivity,false);
assert.deepEqual(Array.from(disconnected.roomConnectivity.unreachable),['Kamar tidur']);


const duplicateExteriorEntries=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.8,wallLength:3,x:.8,y:0},
 {from:'Luar',to:'Ruang keluarga',main:true,width:.8,wallLength:3,x:2.2,y:0}
],windows:[]});
assert.equal(duplicateExteriorEntries.roomConnectivity.entryCount,2);
assert.deepEqual(Array.from(duplicateExteriorEntries.roomConnectivity.duplicateEntryRooms),['Ruang keluarga']);
assert.ok(duplicateExteriorEntries.warnings.some(x=>x.code==='DUPLICATE_EXTERIOR_ENTRY'));
assert.equal(duplicateExteriorEntries.checks.accessPathStatus,'multiple-exterior-entries');

const functional=api.analyze({rooms:[
 {id:'k',name:'Dapur',x:0,y:0,w:2.4,h:2},
 {id:'d',name:'Ruang makan',x:2.4,y:0,w:2.4,h:2},
 {id:'b',name:'Kamar mandi',x:0,y:2,w:1.5,h:1.8},
 {id:'c',name:'Cuci / jemur',x:1.5,y:2,w:1.5,h:1.8}
]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(functional.functionalRelationships.find(x=>x.key==='kitchen-dining').status,'adjacent-without-validated-door');
assert.equal(functional.functionalRelationships.find(x=>x.key==='kitchen-dining').connectedByDoor,false);
assert.equal(functional.functionalRelationships.find(x=>x.key==='bath-laundry').status,'adjacent-without-validated-door');
assert.ok(functional.warnings.some(x=>x.code==='FUNCTIONAL_ACCESS_REVIEW'));
const connectedFunctional=api.analyze({rooms:[
 {id:'k',name:'Dapur',x:0,y:0,w:2.4,h:2},
 {id:'d',name:'Ruang makan',x:2.4,y:0,w:2.4,h:2}
]},{plot:{w:8,h:8},doors:[
 {from:'Luar',to:'Dapur',main:true,width:.9,wallLength:2.4,x:1.2,y:0},
 {from:'Dapur',to:'Ruang makan',width:.9,wallLength:2,x:2.4,y:1}
],windows:[]});
const kitchenDining=connectedFunctional.functionalRelationships.find(x=>x.key==='kitchen-dining');
assert.equal(kitchenDining.status,'connected-by-valid-door');
assert.equal(kitchenDining.connectedByDoor,true);
assert.deepEqual(Array.from(kitchenDining.pairs[0].doorIds),['door-1']);
assert.deepEqual(Array.from(connectedFunctional.roomConnectivity.accessPaths['Ruang makan'].rooms),['Dapur','Ruang makan']);
assert.deepEqual(Array.from(connectedFunctional.roomConnectivity.accessPaths['Ruang makan'].doors),['door-1']);
const separated=api.analyze({rooms:[
 {id:'k',name:'Dapur',x:0,y:0,w:2.4,h:2},
 {id:'d',name:'Ruang makan',x:4,y:0,w:2.4,h:2}
]},{plot:{w:8,h:8},doors:[],windows:[]});
assert.equal(separated.functionalRelationships.find(x=>x.key==='kitchen-dining').status,'not-adjacent');
assert.ok(separated.warnings.some(x=>x.code==='FUNCTIONAL_ADJACENCY_REVIEW'));
const falseDoor=api.analyze({rooms:[
 {id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3},
 {id:'b',name:'Kamar tidur',x:5,y:0,w:3,h:3}
]},{plot:{w:10,h:8},doors:[
 {from:'Luar',to:'Ruang keluarga',main:true,width:.9},
 {from:'Ruang keluarga',to:'Kamar tidur',width:.9}
],windows:[]});
assert.equal(falseDoor.checks.roomConnectivity,false,'a door must not connect rooms without a detected shared wall');
assert.ok(falseDoor.warnings.some(x=>x.code==='DOOR_NO_SHARED_WALL'));


const lParcel=window.TukangKitPlotGeometry.preset('lshape',8,8);
const insideL=api.analyze({rooms:[{id:'inside',name:'Ruang dalam',x:0,y:0,w:3,h:3}]},{plot:{w:8,h:8,polygon:lParcel},doors:[],windows:[]});
assert.equal(insideL.checks.parcelBoundary,true);
assert.equal(insideL.checks.geometry,true);
assert.equal(insideL.plot.area,51.04,'L-shaped parcel area must use its actual polygon, not the bounding rectangle');
const cutoutL=api.analyze({rooms:[{id:'cutout',name:'Ruang area cekung',x:5,y:5,w:2,h:2}]},{plot:{w:8,h:8,polygon:lParcel},doors:[],windows:[]});
assert.equal(cutoutL.checks.bounds,false,'room in the L-shaped cutout must fail geometry bounds');
assert.equal(cutoutL.checks.geometry,false);
assert.ok(cutoutL.errors.some(x=>x.code==='ROOM_OUTSIDE_PARCEL_SHAPE'));
const offsetParcel=lParcel.map(p=>({x:p.x+10,y:p.y+20}));
const offsetRoom=api.analyze({rooms:[{id:'offset',name:'Ruang koordinat geser',x:10,y:20,w:3,h:3}]},{plot:{w:8,h:8,polygon:offsetParcel},doors:[],windows:[]});
assert.equal(offsetRoom.checks.geometry,true,'offset parcel coordinates should use polygon bounds, not origin zero');


const invalidReferences=api.analyze({rooms:[{id:'a',name:'Ruang keluarga',x:0,y:0,w:3,h:3}]},{plot:{w:6,h:6},doors:[{from:'Ruang misterius',to:'Ruang keluarga',width:.9,wallLength:3,x:1.5,y:0}],windows:[{room:'Ruang tak dikenal',side:'front',x:1.5,y:0,width:1.2,sill:1,head:2.1}]});
assert.equal(invalidReferences.doorReview[0].fromReferenceValid,false,'door source must resolve to a unique room or a recognized exterior source');
assert.equal(invalidReferences.windowReview[0].roomReferenceValid,false,'window room must resolve to one unique room');
assert.ok(invalidReferences.warnings.some(x=>x.code==='DOOR_ROOM_REFERENCE_INVALID'));
assert.ok(invalidReferences.warnings.some(x=>x.code==='WINDOW_ROOM_REFERENCE_INVALID'));
assert.equal(invalidReferences.invalidReferences.length,2);


const blockedDoor=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:4,h:4}],objects:[{id:'sofa-block',kind:'sofa',name:'Sofa penghalang',x:1.5,y:-.3,w:1,h:.5}]},{plot:{w:6,h:6},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:1,wallLength:4,x:2,y:0}],windows:[]});
assert.equal(blockedDoor.doorClearanceReview[0].status,'opening-obstructed','furniture intersecting the explicit door opening plane must be flagged');
assert.ok(blockedDoor.warnings.some(x=>x.code==='DOOR_OPENING_OBSTRUCTED'));
assert.equal(blockedDoor.doorClearanceReview[0].swingArc,'not-assessed','opening-plane clearance must not be misrepresented as swing-arc validation');
const clearDoor=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:4,h:4}],objects:[{id:'sofa-clear',kind:'sofa',x:1,y:1,w:1,h:1}]},{plot:{w:6,h:6},doors:[{from:'Luar',to:'Ruang keluarga',main:true,width:1,wallLength:4,x:2,y:0}],windows:[]});
assert.equal(clearDoor.doorClearanceReview[0].status,'opening-plane-clear');
assert.equal(clearDoor.doorClearanceReview[0].clearWidth,'not-assessed');
const blockedWindow=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:4,h:4}],objects:[{id:'lemari-window',kind:'wardrobe',name:'Lemari penghalang jendela',x:1.5,y:-.3,w:1,h:.5}]},{plot:{w:6,h:6},wallHeight:3,doors:[],windows:[{room:'Ruang keluarga',side:'front',x:2,y:0,width:1,sill:.9,head:2.1}]});
assert.equal(blockedWindow.windowClearanceReview[0].status,'opening-obstructed','furniture intersecting a window opening plane must be flagged');
assert.ok(blockedWindow.warnings.some(x=>x.code==='WINDOW_OPENING_OBSTRUCTED'));
assert.equal(blockedWindow.windowClearanceReview[0].verticalClearance,'not-assessed','window clearance must not imply furniture height or vertical clearance was assessed');
const clearWindow=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:4,h:4}],objects:[{id:'sofa-away',kind:'sofa',x:1,y:1,w:1,h:1}]},{plot:{w:6,h:6},wallHeight:3,doors:[],windows:[{room:'Ruang keluarga',side:'front',x:2,y:0,width:1,sill:.9,head:2.1}]});
assert.equal(clearWindow.windowClearanceReview[0].status,'opening-plane-clear');
const overlappingWindows=api.analyze({rooms:[{id:'r',name:'Ruang keluarga',x:0,y:0,w:4,h:4}]},{plot:{w:6,h:6},wallHeight:3,doors:[],windows:[{room:'Ruang keluarga',side:'front',x:1.5,y:0,width:1,sill:.9,head:2.1},{room:'Ruang keluarga',side:'front',x:2,y:0,width:1,sill:.9,head:2.1}]});
assert.ok(overlappingWindows.warnings.some(x=>x.code==='OPENING_OVERLAP'),'overlapping windows on one wall must be flagged');


console.log('PASS: architectural bounds, overlap, dimension-review status, and explicit unvalidated checks.');
