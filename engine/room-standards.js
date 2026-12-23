(function(){
'use strict';
var profiles=[
 {test:/carport|garasi/,area:15,minW:2.7,minH:5,aspect:.58,zone:'front',kind:'Carport'},
 {test:/taman|void/,area:4,minW:1.8,minH:1.8,aspect:1,zone:'front',kind:'Taman / void'},
 {test:/kamar tidur|bedroom/,area:7.2,minW:2.4,minH:2.7,aspect:.9,zone:'private',kind:'Kamar tidur'},
 {test:/keluarga/,area:9,minW:2.7,minH:2.8,aspect:1.05,zone:'public',kind:'Ruang keluarga'},
 {test:/tamu/,area:7.5,minW:2.5,minH:2.7,aspect:.95,zone:'public',kind:'Ruang tamu'},
 {test:/makan/,area:6,minW:2.2,minH:2.4,aspect:1,zone:'public',kind:'Ruang makan'},
 {test:/dapur/,area:5,minW:1.8,minH:2.4,aspect:.8,zone:'service',kind:'Dapur'},
 {test:/mandi|toilet|wc/,area:2.4,minW:1.2,minH:1.8,aspect:.7,zone:'service',kind:'Kamar mandi'},
 {test:/cuci|jemur/,area:3,minW:1.4,minH:1.8,aspect:.8,zone:'service',kind:'Cuci / jemur'}
];
function get(name){var s=String(name||'').toLowerCase();return profiles.find(function(p){return p.test.test(s);})||{area:6,minW:1.8,minH:2,aspect:1,zone:'private',kind:String(name||'Ruang').trim()};}
function normalizeName(name){return get(name).kind;}
window.TukangKitRoomStandards={version:'0.1.0',get:get,normalizeName:normalizeName,list:profiles.map(function(p){return {kind:p.kind,area:p.area,minW:p.minW,minH:p.minH,zone:p.zone};})};
})();