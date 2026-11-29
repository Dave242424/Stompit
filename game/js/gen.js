/* ================= Fjell hvor som helst ================= */
// Du velger et sted på verdenskartet, og spillet lager et oppdiktet fjell som passer stedet. Breddegraden bestemmer sola,
// mørketida, tregrensa og snøen. Ligger stedet ved kysten, i et fjellbelte eller ved vulkaner, foreslås en form som passer.
// Høydene er ikke ekte: de kommer fra en formel med et frø, så samme sted og frø gir alltid det samme fjellet.
// Kystlinjene er fra Natural Earth (fri til all bruk), forenklet til kvart grader.
const LAND_TXT = '-238,-320 -3,-4 -17,0 -7,3 17,-1 6,3 4,-1;-637,-318 -8,-1 -10,5 10,0 8,-4;-181,-312 5,-2 3,-6 -29,-4 -15,1 13,5 9,6 14,0;-485,-294 10,0 -6,-2 -9,1 5,1;-396,-288 9,0 2,-2 -18,0 -6,2 13,0;-274,-284 -1,-5 -9,-1 -6,0 2,2 -9,-1 -3,2 12,2 1,7 6,2 7,-8;-720,-339 4,2 18,-1 18,2 48,-5 38,-1 22,2 0,2 -42,3 3,7 -16,4 24,-1 17,4 -12,4 -23,1 -11,4 -1,4 28,-2 21,4 -1,4 5,1 3,-1 36,5 62,-1 23,3 7,-4 46,-2 3,2 -10,3 -5,6 30,-4 25,1 3,3 16,-4 15,-1 5,2 16,-3 29,4 7,4 -5,9 4,5 -1,5 2,1 17,9 21,6 2,-1 -1,-1 -18,-4 -3,-3 3,-3 -7,-1 -8,-6 10,-5 6,-6 4,-12 -14,-6 -25,-6 -27,0 14,-5 -17,-2 0,-3 11,-4 62,-9 6,-3 34,6 28,-1 8,3 49,4 -5,4 -24,-1 0,5 2,1 25,5 46,6 7,3 1,2 -4,1 4,2 13,3 8,5 11,-2 3,3 10,-2 14,1 2,-2 32,7 7,0 5,-3 11,3 7,-2 16,2 13,-3 18,1 20,3 7,5 20,-5 63,16 7,-1 10,-5 11,-3 10,2 20,-2 3,-5 -8,-4 5,-2 -4,-4 7,-2 5,1 11,8 16,2 5,5 15,4 16,0 5,4 7,-4 24,-1 16,1 12,7 14,-6 29,4 8,-3 17,-2 14,3 22,-1 24,2 1,4 10,-7 32,0 5,-4 8,-2 15,-1 7,1 29,-8 23,-1 16,-4 -8,-8 -13,-3 -10,-7 0,-3 5,-5 9,-2 -21,-2 -8,-7 39,-11 35,-3 -1433,-1;-271,-215 11,-4 -2,-2 -6,1 -5,-2 -4,0 -12,4 -10,7 15,-5 7,6 2,-1 4,-4;-234,-204 3,-2 -1,-2 -11,-1 -2,2 11,3;281,-199 -6,0 1,5 6,-2 -1,-3;582,-163 11,0 -1,-10 -8,-1 -5,9 0,2 3,0;692,-164 5,-1 -6,-8 1,-2 -6,-2 -4,-7 -5,-3 -10,2 1,5 14,8 6,8 3,2 1,-2;698,-145 3,-4 0,3 6,-6 7,1 -2,-6 -3,0 -5,-8 -3,-2 -2,2 2,3 -1,2 -5,2 3,3 1,5 -8,12 6,-3 1,-4;668,-89 -6,2 -6,7 12,-9;713,-69 1,-4 -4,0 1,3 2,1;-720,-66 1435,-2 -1,1 4,1 -1437,2 -1,-2;200,-54 2,-9 -3,0 0,-4 -11,-33 -6,-2 -6,2 -3,12 5,8 -2,10 2,5 7,2 6,5 6,10 3,-6;574,-55 2,-3 2,1 3,-3 5,-16 9,-6 4,-7 4,-1 1,-4 9,-10 1,-8 -2,-12 -11,-19 -1,-7 -15,-6 -5,2 0,2 -6,-3 -11,3 -5,7 -6,3 1,4 -6,-3 5,6 -1,3 -7,-8 -3,2 -4,8 -12,4 -20,-3 -8,-3 -2,-4 -15,0 -8,-4 -6,0 -6,3 3,4 0,7 -10,22 2,-2 -1,4 3,-3 -3,7 3,11 0,-3 10,7 16,4 9,13 2,-3 1,1 -1,2 1,2 2,-1 6,8 5,2 5,-4 5,-1 0,2 4,8 8,2 -3,3 2,0 12,-4 5,2 2,-2 -4,-4 -2,-7 19,-11 2,2 4,9 2,16 1,1 1,-2 3,-10;483,-41 -7,3 4,1 3,-4;498,-41 -4,0 2,4 13,3 -11,-7;472,-32 5,-3 -10,-1 5,4;492,-32 -1,-3 -11,0 3,2 9,1;434,-27 8,-1 1,2 20,-7 -5,-2 -25,4 -12,4 3,3 10,-3;624,-27 -3,1 -3,5 6,-6;608,-22 -7,-3 -8,2 6,1 2,2 0,-2 2,0 4,3 -1,2 3,0 -1,-5;522,-12 1,-3 -11,1 1,3 9,-1;613,-18 -2,-1 -1,4 -7,4 6,-2 4,-5;537,-5 1,-6 4,-2 3,4 8,2 25,-8 6,-7 7,-2 1,-2 -4,-1 1,-3 14,-12 -11,1 -8,9 -5,1 -6,-2 1,-3 -3,-1 -14,5 -7,-2 5,5 -3,7 -17,8 -3,-2 -4,5 7,2 -6,0 -7,5 8,3 7,-4;501,6 -6,-5 -14,0 -1,-3 4,-4 9,4 -7,-6 7,-13 -4,0 2,3 -5,0 -2,7 -3,-1 1,-10 -5,0 1,8 -3,3 5,13 4,3 8,-1 9,2;515,5 -3,-9 -2,11 2,2 3,-4;423,-23 -4,0 -9,6 -16,24 -13,15 9,-1 13,-13 4,0 8,-8 -1,-3 10,-9 -1,-11;471,7 5,-3 -5,-1 -1,-6 -4,-3 -1,-10 -1,1 -5,-1 -6,4 -5,-2 -1,2 -6,0 -1,6 -4,4 0,7 3,3 6,-1 0,4 7,1 15,16 10,-6 -8,-9 2,-6;506,34 0,-5 -1,-4 -2,4 -2,-2 1,-5 -5,3 0,4 -3,2 -6,-2 6,6 1,-2 7,3 0,3 3,-2 1,-3;325,25 -4,-1 -2,3 2,12 6,-9 -2,-5;496,41 -4,-5 -2,3 2,5 2,0 -1,-3 3,4 0,-4;474,37 -5,-4 9,12 1,-3 -5,-5;488,48 4,-2 -4,-4 0,6;502,49 1,-5 -3,1 1,-4 -2,0 -2,5 3,1 -3,3 5,-1;485,74 4,0 1,-6 -3,-4 0,-7 9,-2 0,-5 -4,4 -1,-1 -3,2 -5,0 1,3 -4,2 0,5 1,-1 2,10 2,0;-308,71 -5,2 5,1 3,-2 -3,-1;-290,79 10,0 7,-5 -2,-1 -8,1 -3,-4 -3,3 -7,-1 -1,3 8,0 -5,4 4,0;441,75 -3,-2 -3,1 0,3 8,3 -2,-5;-622,76 -2,0 1,5 4,-3 -3,-2;-319,91 22,-10 -14,-2 3,3 -5,1 -2,3 -12,3 -2,1 2,1 -13,-3 11,5 10,-2;485,91 -2,-3 -3,6 6,7 2,-1 -3,-9;539,137 -2,-4 -2,1 -3,-3 -3,1 3,4 7,1;138,143 -6,-5 -3,2 9,3;95,143 10,-2 -6,-1 -5,1 1,2;62,153 -2,-7 -10,4 0,3 12,0;37,165 2,-3 0,-5 -4,-1 -2,8 4,1;564,149 -3,-8 -12,-3 -6,-4 -3,1 0,3 -16,-2 4,-3 -3,-7 -2,-2 -2,2 1,3 -4,4 12,9 13,0 4,7 3,-2 8,6 3,12 4,1 3,-6 -4,-11;38,169 -1,-3 -3,3 4,3 0,-3;576,177 5,1 1,-5 -6,-1 -3,-4 -7,3 -2,-5 -4,0 -1,4 2,3 5,1 2,8 8,-5;-255,186 7,0 -3,-2 -6,2 1,2 1,-2;-494,194 -9,1 -9,5 -1,3 10,-2 9,-7;-225,203 -2,-4 2,2 3,-1 -1,-2 9,-1 -1,-3 3,1 1,-5 -1,-3 -5,0 0,4 -5,-3 -2,0 3,2 -4,1 -12,-1 2,3 -2,1 8,9 6,4 1,-1 -3,-3;-531,216 4,0 -1,-4 3,-3 -7,5 -1,3 2,-1;575,203 4,-7 -6,1 -3,-6 4,-4 0,-2 -3,2 -3,-3 1,20 -3,4 1,5 3,2 -1,2 2,0 4,-14;-27,209 -13,-2 3,4 -2,5 12,5 4,-3 -4,-9;51,222 -3,-3 -4,4 5,1 2,-2;-612,228 -4,-1 -3,3 9,2 1,-2 -3,-2;-12,235 -4,-5 8,1 -4,-7 4,0 10,-12 5,-1 -3,-4 2,-2 -27,-5 -2,1 9,5 -7,2 4,1 -2,2 1,3 6,0 0,2 -7,3 -1,4 -2,-2 -3,6 5,8 8,0;-328,251 -4,-2 -4,1 3,2 5,-1;-687,255 12,-2 -3,-1 -8,1 -1,2;-341,263 21,-8 -4,-1 -8,2 -10,-4 -1,3 -6,-1 4,2 1,7 3,0;-58,266 -1,-3 5,-2 -21,-7 -16,2 4,2 -9,2 7,2 -8,0 2,3 6,1 7,-3 6,2 18,1;-303,269 -5,-1 -1,2 5,3 4,-1 -3,-3;-720,276 20,-7 0,-3 3,-1 -1,3 11,0 7,-4 -10,-2 -2,-5 -13,4 -8,1 -2,2 -5,-1 2,-1 -2,-2 1440,0 -10,-2 7,-6 0,-3 -8,1 -14,-3 -14,-7 -5,2 -11,-3 -2,2 -9,-2 -6,-6 5,-3 -1,-5 -3,-1 -2,-3 1,-2 -7,-2 -1,-4 -6,-1 -1,-4 -6,-4 -5,18 2,5 3,4 6,1 22,13 3,5 -5,0 -2,-3 -11,-5 -3,5 -10,-1 -10,-7 3,-2 -15,-2 0,3 -6,1 -5,-2 -25,-1 -28,-17 6,-1 6,-3 7,2 5,-5 1,-3 -4,-4 -2,-11 -7,-9 -14,-11 -5,-3 -5,2 -9,-5 -1,-4 -9,-5 0,-2 8,-10 -2,-7 -10,-2 -2,9 3,1 -2,3 -6,1 2,6 -4,2 -13,-4 5,6 -2,2 -11,-7 -4,0 -2,-2 6,-5 3,-1 4,2 6,-1 1,-2 -6,-1 -7,-7 4,-3 7,-10 0,-3 -3,-1 3,-4 -1,-6 -2,0 -10,-15 -11,-7 -21,-5 -1,-5 -2,0 -1,5 -5,1 -10,-8 -1,-3 13,-15 1,-7 0,-7 -16,-13 -1,6 -6,3 -4,6 -7,2 1,3 -4,0 -3,-17 2,0 3,-7 10,-8 5,-17 -3,0 -8,6 -6,15 -6,8 -1,-3 2,15 -6,22 -8,-5 -4,1 0,9 -11,18 -4,0 -1,-4 -13,-1 -2,-5 -6,-3 -11,-12 -8,-2 -2,-23 -9,-9 -4,4 -12,28 -3,21 -9,-1 -5,4 2,2 -2,1 -7,5 -5,6 -19,-2 -16,3 -4,6 -7,-3 -13,5 -6,10 -8,-1 3,-9 6,-4 2,-8 1,5 2,-1 1,-7 9,0 9,10 2,-9 8,-3 4,-5 -8,-8 0,-5 -10,-7 -11,-3 -1,-4 -14,-6 -21,-5 -4,10 1,6 -14,18 -3,10 -4,2 -9,15 -2,0 1,6 -4,-7 -6,8 13,-23 -1,-4 5,-4 3,-14 4,-2 3,-8 16,-14 -2,-3 7,-5 26,6 0,-5 -13,-26 -30,-27 -4,-9 -2,-7 3,-1 -1,-7 5,-9 1,-16 -5,-8 -8,-3 -11,-9 3,-9 0,-8 -12,-7 2,-2 -3,-10 -16,-16 -10,-5 -13,1 -12,-4 -5,4 0,8 -12,19 -4,20 -10,16 0,9 8,15 0,5 -7,23 -13,16 4,16 -1,3 -4,4 -10,-2 -7,8 -10,0 -15,-6 -11,2 -11,-4 -6,2 -14,10 -9,15 -7,5 -1,5 -3,5 4,6 1,7 -3,16 10,17 20,15 -1,5 2,5 9,6 4,7 15,-2 15,5 32,3 3,0 0,-2 3,1 -2,-2 2,-3 -3,-8 20,-6 2,-3 13,-5 4,3 1,5 5,2 30,-8 8,3 4,-2 7,0 3,2 6,13 1,8 -6,0 -9,-3 -3,3 -8,-2 -8,2 -6,6 2,3 -2,2 4,4 6,0 2,3 8,-1 9,4 7,0 12,-4 8,0 6,4 -1,3 -19,10 6,4 -2,2 5,2 -16,-4 0,-2 6,-1 -1,-2 -9,-3 -3,1 1,2 -4,1 4,2 -1,1 -10,2 -4,-6 -4,0 -4,-10 4,-6 -5,0 -5,-3 -1,2 -4,1 -5,-1 3,-3 -2,0 -5,1 5,-10 -4,1 2,-2 -3,-1 2,-3 -3,0 -3,1 -3,6 -6,8 0,6 -14,7 -4,6 -4,-1 0,3 -3,1 -4,-1 1,-6 11,-8 3,0 0,-2 10,-5 -1,-2 -6,3 -1,-3 3,-1 -1,-2 -4,-4 -1,0 1,4 -2,4 -14,7 -6,5 -1,4 -5,1 -10,-4 -14,-1 0,-4 -9,-4 -4,-7 1,-2 -9,-8 -8,0 -5,-3 -4,4 -10,-1 1,6 -3,2 3,8 -3,9 6,3 24,-1 2,2 1,8 -7,6 -6,2 0,3 12,0 -2,4 4,-2 9,4 2,3 8,2 4,6 13,2 3,2 -3,6 2,6 8,3 -1,-3 3,-2 -5,-4 1,-4 4,-2 6,2 6,-3 14,4 9,-1 6,3 -1,6 2,3 4,1 3,-3 3,0 2,6 -4,0 -1,3 19,1 4,2 -4,2 -21,-3 -6,4 1,4 -2,3 2,3 16,7 -6,4 -7,-1 -4,-3 0,-2 -14,-7 -3,-6 7,-5 -4,-4 -4,-1 -3,-11 -5,1 -3,-3 -4,-1 -11,17 -7,-5 -6,-1 -5,2 -3,14 4,2 18,8 17,13 18,8 15,2 6,3 15,1 12,-3 -5,-1 4,-3 5,2 32,-8 4,-5 -5,-2 -6,-1 -21,3 6,-3 1,-6 8,-3 -2,4 3,2 9,-3 4,1 -3,3 9,4 8,-2 2,3 -3,2 2,3 -3,2 11,-1 2,-2 -5,-1 0,-2 3,-1 30,8 3,0 -4,-2 21,3 5,-3 4,3 -4,2 2,1 32,-7 3,2 -9,4 1,2 -2,4 7,4 3,3 13,0 1,-2 -4,-3 4,-4 -1,-6 5,-2 -10,-9 5,0 10,6 -2,2 2,3 -5,0 -1,3 4,4 -6,3 8,2 -1,3 4,-2 -2,-4 4,0 -1,2 6,2 16,-2 -4,3 0,5 25,1 -3,2 5,2 54,6 5,3 9,2 7,-2 -5,0 9,-1 1,-2 15,1 13,-4 -1,-2 -18,-4 14,-1 2,-3 8,2 31,-3 0,3 15,-1 6,-2 2,-2 -2,-2 11,-5 4,4 6,-1 24,0 -2,4 5,1 36,-2 14,-6 24,0 3,-1 0,-3 5,-1 27,0 7,-3 5,1 -3,3 2,1 32,-2 -1434,-2;-383,276 -2,-1 -14,3 6,3 10,-5;-720,286 10,-1 -10,-2 0,3;-362,278 0,-4 5,3 5,-3 -1,-3 4,-2 7,6 0,5 12,-1 5,-2 -3,-4 3,-3 -1,-2 -7,-2 -10,0 -6,-7 -11,-3 -3,-2 0,-2 -10,-4 -4,-4 -2,-8 6,-1 4,-7 5,1 24,-8 11,0 0,-8 9,-8 6,5 -5,9 6,2 7,5 -3,6 -5,3 5,4 -3,10 17,1 10,-5 7,-1 1,-8 6,-3 6,2 7,6 12,-13 -1,-3 18,-6 1,-4 5,-2 0,-4 -17,-8 -26,0 -18,-14 9,6 15,4 3,-2 -3,-3 2,-7 12,-1 4,4 3,-4 -22,-10 -3,0 -1,4 7,3 -11,0 1,-2 -15,-7 0,-3 3,-2 -15,-3 7,0 -8,-1 -4,-7 -2,2 2,-4 -4,-5 1,3 -2,5 0,-5 -3,1 3,-1 2,-10 -22,-16 0,-6 5,-12 -2,-7 -3,0 -2,2 -4,9 -1,4 -4,4 -4,-1 -6,3 -11,-1 -1,0 1,-4 -4,-1 -14,3 -11,-6 -3,-3 0,-7 -2,-13 6,-13 7,-4 10,2 5,2 2,7 13,2 1,-3 -4,-10 -2,1 0,-8 -3,-2 16,0 6,-3 -1,-17 6,-8 3,-1 8,3 11,-3 4,3 3,6 6,1 7,5 2,-2 -3,-2 1,-10 3,3 -2,5 5,2 1,3 7,-7 8,1 5,-3 3,3 9,0 -3,-1 1,-2 7,-2 0,-4 7,-2 7,-8 13,-1 11,-6 3,-9 2,-1 -3,-6 1,-1 8,-1 0,-4 3,3 11,-4 2,-5 4,1 14,-1 11,-8 7,-2 3,-8 -2,-7 -14,-16 -2,-19 -7,-17 -4,-4 -11,-1 -12,-7 -3,-4 -2,-11 -19,-23 -10,-1 -9,3 0,-2 5,-3 2,-7 -4,-5 -6,-2 -12,0 0,-8 -2,-1 -9,0 0,-4 5,0 1,-2 -7,-4 -1,-6 -7,-2 -1,-3 7,-4 -1,-4 -13,-10 4,-6 -10,-3 -1,-3 -16,6 -2,14 5,7 -6,1 4,4 2,7 4,-2 2,8 -3,2 -1,-5 -2,0 4,16 -1,8 1,1 7,18 0,15 2,4 3,32 0,6 -5,4 -18,10 -15,30 -6,4 1,2 -2,4 7,8 -5,2 0,5 4,7 5,3 1,5 5,4 -4,18 -5,3 -4,-4 2,-2 -4,-1 0,2 -10,3 -6,6 0,-2 -3,2 0,4 -8,8 1,1 -15,3 -14,9 -7,-2 -28,10 -8,7 1,6 -3,5 -13,11 0,4 -12,10 -4,9 -2,1 -4,1 0,-6 13,-14 3,-10 5,-4 -2,-2 -9,8 0,5 -11,7 3,3 -5,4 -7,14 -5,4 -8,2 -16,23 0,10 2,11 -3,11 7,-1 2,-4 -1,8 -19,7 -1,6 -6,2 0,3 -11,8 -8,10 -11,1 -12,5 -29,6 -5,-1 1,-3 -15,-3 1,6 5,1 -1,1 -14,-8 3,-2 -4,-2 -17,-9 -25,-6 28,12 3,6 -8,-2 -5,2 -7,-1 1,4 -8,0 -9,7 6,7 15,2 -3,3 3,1 -17,-1 -12,5 14,3 3,0 0,-2 8,0 -20,9 2,3 12,1 5,4 22,4 9,-2 43,-2 28,-5 27,5 3,-2 3,3 10,-4 5,3 1,-3 11,1 25,-3 5,-2 -5,-2 21,0 4,-2 5,2 -4,1 2,2 8,0 19,-4 12,0 0,3 3,0 7,-1 -1,-4 3,3 3,0 2,4 -9,4 0,5 5,3 9,-3 6,-4 -4,-2 8,-1;-457,292 -2,-1 9,1 6,-2 4,2 7,-5 2,1 -3,4 8,0 4,-1 4,-7 14,-4 0,-2 -7,0 3,-2 -2,-1 -14,2 -29,-3 -11,3 -5,3 19,1 -22,1 -2,2 10,1 -14,1 7,5 14,1;-418,294 -4,-3 -6,3 10,0;-305,292 -13,-1 -6,2 3,2 9,0 7,-3;-346,293 3,-3 4,3 10,2 7,-4 -1,-3 12,3 14,-4 1,-2 7,1 17,-6 4,-3 -7,-2 28,-8 -9,-7 -11,6 -5,-1 -1,-2 12,-5 2,-4 -1,-3 -15,4 10,-7 -19,4 -15,7 -12,-2 -3,1 2,3 16,1 -1,1 6,6 -1,2 -15,5 2,1 -11,4 -9,-2 -30,3 -3,1 4,2 -6,0 -1,4 7,5 11,1 -3,-2;-401,295 11,0 2,-1 -4,-2 6,-2 -1,-3 -10,-2 -13,5 8,1 -4,2 5,2;574,293 -15,0 9,2 6,-2;-373,291 -4,-3 -5,0 -2,6 6,3 16,-2 -11,-4;-482,286 -10,-2 -12,3 8,8 -4,2 30,0 8,-3 -15,-4 -5,-4;603,300 -5,-1 -14,2 19,-1;-374,300 -3,-2 -10,2 8,3 5,-3;580,302 -3,-3 -21,-1 -8,3 2,3 5,1 25,-3;-394,307 3,-2 -2,-5 -17,2 0,3 16,2;-433,305 9,-1 1,-2 -2,-2 -30,-2 0,1 8,2 -24,0 9,5 26,-4 -6,4 4,1 5,-2;230,283 -15,0 -9,3 0,2 4,1 0,2 8,4 -4,0 10,4 -1,1 42,7 10,-1 -41,-9 -12,-8 0,-3 8,-3;-379,308 13,-1 3,-1 -1,-2 7,-2 32,1 6,-3 -34,-2 -17,1 -2,5 -4,1 -12,2 1,2 8,-1;-465,311 0,-3 -3,-2 -23,-2 15,6 11,1;-441,311 -13,0 9,2 6,-1 -2,-1;99,311 -16,0 3,1 -3,1 9,1 7,-3;-383,312 -9,0 -3,3 13,-1 -1,-2;-400,313 1,-1 -22,2 4,1 -5,2 22,-4;420,313 -22,-1 10,5 13,-2 -1,-2;73,319 13,-3 -10,-2 -8,-7 -4,0 -9,3 4,1 -14,4 -3,4 26,1 5,-1;102,322 8,-2 -18,-2 -23,3 33,1;205,322 -15,-2 -4,1 2,1 -9,0 21,2 5,-2;400,316 -20,0 -15,5 19,4 17,-6 -1,-3;-348,319 5,-2 -20,-4 -9,0 -4,2 3,3 -7,-1 -7,4 10,3 -2,1 9,0 19,-4 3,-2;-274,332 26,-3 -23,-3 9,0 -23,-7 -23,-2 6,0 -3,-1 3,-2 -17,-5 7,-2 -10,-2 -36,1 0,2 7,1 -2,3 13,-2 -12,3 12,4 -8,4 21,1 -23,0 -16,6 24,3 9,-2 3,2 13,2 43,-1;-108,334 25,-3 -43,-3 34,0 4,-1 -5,-2 30,3 14,-3 -31,-4 9,0 -8,-6 0,-4 5,-3 -13,-1 8,-3 1,-3 -5,0 6,-4 -9,0 4,-2 -1,-1 -11,-1 5,-4 -10,0 10,-3 2,-3 -7,-1 -8,4 1,-3 -4,-2 16,0 -22,-7 -16,-2 -10,-5 -22,-5 -6,-8 -6,-3 1,-3 -4,-8 -19,3 -14,12 -2,6 -6,3 2,3 -3,2 4,4 6,2 3,5 -11,-3 -5,1 2,5 11,-1 -17,5 4,3 -15,12 -11,2 -29,0 -12,4 19,2 -26,2 0,2 30,4 2,1 -11,1 23,5 -2,2 22,2 17,-1 10,2 24,-3 -10,2 1,2 13,2 66,1';
let LAND = null;
function landRings() {
  if (LAND) return LAND;
  // Ringer som krysser datolinja gjøres sammenhengende (lengdegraden kan gå forbi ±180), og tegnes da to ganger
  LAND = LAND_TXT.split(';').map(r => {
    const p = r.split(' ').map(q => q.split(',').map(Number)), out = []; let x = 0, y = 0, px = null;
    p.forEach(([dx, dy], i) => { x = i ? x + dx : dx; y = i ? y + dy : dy; let lo = x / 4; if (px != null) { while (lo - px > 180) lo -= 360; while (lo - px < -180) lo += 360; } px = lo; out.push([lo, y / 4]); });
    return out;
  });
  return LAND;
}
function onLand(lat, lon) {
  for (const L of [lon, lon - 360, lon + 360]) {
    let inside = false;
    for (const R of landRings()) for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
      const [xi, yi] = R[i], [xj, yj] = R[j];
      if ((yi > lat) !== (yj > lat) && L < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}
const wrapLon = l => ((l + 540) % 360) - 180;
function nearSea(lat, lon, r) { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (!onLand(lat + Math.sin(a) * r, wrapLon(lon + Math.cos(a) * r / Math.max(0.2, Math.cos(lat * DEG))))) return true; } return false; }
// Grove fjellbelter (egne anslag, ikke nøyaktige): breddegrad fra–til, lengdegrad fra–til, hvor høyt og bratt, høyden i dalen
const GEN_BELTS = [
  [43.5, 48, 5, 16, 1, 1100], [42, 43.6, -2, 3, 0.8, 900], [59, 70.5, 5, 20, 0.75, 300], [41, 44, 39, 49, 1, 1300], [27, 37, 70, 100, 1, 2900],
  [39, 52, 70, 95, 0.9, 1600], [35, 60, -125, -104, 1, 1500], [55, 64, -155, -125, 1, 500], [-55, 10, -80, -63, 1, 1800], [31, 45.5, 129, 146, 0.8, 500],
  [-47, -40, 166, 175, 0.9, 500], [29, 37, -10, 10, 0.7, 1200], [27, 39, 44, 62, 0.8, 1400], [34, 47, -84, -68, 0.4, 300], [50, 68, 56, 62, 0.4, 300],
  [44, 50, 18, 27, 0.6, 600], [5, 15, 35, 43, 0.8, 2200], [36, 42, 20, 29, 0.6, 500], [60, 70, 140, 180, 0.6, 300], [50, 62, 155, 165, 0.8, 300],
];
const GEN_VOLC = [[63, 67, -25, -13], [31, 45.5, 129, 146], [50, 62, 155, 165], [40, 49, -123, -120], [-28, -14, -72, -66], [-10, 6, 95, 130], [-40, -37, 174, 178],
  [-4, 3, 35, 39], [18, 23, -161, -154], [18, 21, -105, -96], [37, 41, 13, 16], [51, 60, -180, -150], [5, 19, 119, 127], [27, 29.5, -18.5, -13]];
const inBox = (lat, lon, b) => lat >= b[0] && lat <= b[1] && lon >= b[2] && lon <= b[3];
const GEN_SHAPES = {
  alpine: { name: 'Alpine massif', desc: 'High peaks, ridges and bowls above a valley village' },
  fjord: { name: 'Fjord mountains', desc: 'Steep mountains straight up from the sea' },
  volcano: { name: 'Volcano', desc: 'One big cone with gullies down every side' },
  hills: { name: 'Rolling hills', desc: 'Gentle, wooded fells for families and cross-country' },
};
// Hva passer stedet?
function genSuggest(lat, lon) {
  const land = onLand(lat, lon), coast = land && (nearSea(lat, lon, 0.7) || nearSea(lat, lon, 1.5));
  const belt = GEN_BELTS.find(b => inBox(lat, lon, b)), volc = GEN_VOLC.some(b => inBox(lat, lon, b));
  const relief = belt ? belt[4] : 0.3, a = Math.abs(lat);
  let shape = 'hills';
  if (volc && relief >= 0.6) shape = 'volcano';
  else if (coast && a > 55) shape = 'fjord';
  else if (relief >= 0.7) shape = 'alpine';
  else if (coast && relief >= 0.5) shape = 'fjord';
  else if (volc) shape = 'volcano';
  return { land, coast, belt: !!belt, volc, relief, valley: belt ? belt[5] : null, shape };
}
// Tregrensa synker mot polene (grove tall fra fjellbjørk i nord til skyskog i tropene)
const TREE_LAT = [[0, 3700], [20, 3500], [30, 3000], [40, 2300], [46, 1950], [55, 1300], [62, 900], [69, 480], [74, 120], [90, 0]];
function genTreeLine(lat) { const a = Math.abs(lat); for (let i = 0; i < TREE_LAT.length - 1; i++) { const [a0, h0] = TREE_LAT[i], [a1, h1] = TREE_LAT[i + 1]; if (a <= a1) return lerp(h0, h1, (a - a0) / (a1 - a0)); } return 0; }
// Høyden i dalen og på toppen, etter formen og hvor høyt landet ligger
function genHeights(P) {
  const S0 = genSuggest(P.lat, P.lon), r = S0.relief, a = Math.abs(P.lat), trop = a < 30 ? 1400 * (1 - a / 30) : 0;
  let base = S0.valley != null ? S0.valley : lerp(250, 900, r);
  if (P.shape === 'fjord') base = 0;
  else if (P.shape === 'hills') base = Math.min(base, 400) + trop * 0.6;
  else base += trop * 0.5;
  const rise = { alpine: lerp(1300, 2100, r), fjord: lerp(1000, 1650, r), volcano: lerp(1500, 2300, r), hills: lerp(450, 750, r) }[P.shape];
  return { base: Math.round(base), top: Math.round(base + rise) };
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const GEN_PEAK = [['Raven', 'Storm', 'Silver', 'Frost', 'North', 'Eagle', 'Cloud', 'Wolf', 'Iron', 'Crystal', 'Cinder', 'Thunder', 'Mist', 'Lynx', 'Granite', 'Ember', 'Glacier', 'Star'], [' Peak', ' Horn', ' Ridge', ' Dome', ' Spire', ' Crest', ' Tooth', ' Crown']];
const GEN_PLACE = [['Pine', 'Lake', 'Snow', 'Elk', 'Birch', 'Willow', 'Fox', 'Stone', 'Bear', 'Juniper', 'Larch', 'Otter'], [' Village', ' Hollow', 'vale', ' Landing', ' Crossing', 'wood']];
function genNames(seed, shape) {
  const R = mulberry(seed * 7919 + 13), pick = A => A[Math.floor(R() * A.length)], used = new Set(), peaks = [];
  while (peaks.length < 4) { const a = pick(GEN_PEAK[0]); if (used.has(a)) continue; used.add(a); peaks.push(a + pick(GEN_PEAK[1])); }
  return { peaks, place: pick(GEN_PLACE[0]) + (shape === 'fjord' ? pick([' Harbour', ' Bay', ' Landing']) : pick(GEN_PLACE[1])) };
}
// Høydeformelen for stedet. Den samme formelen gir kartet (9 x 9 km) og fjellene rundt (64 x 64 km).
function genDef(P) {
  const H = genHeights(P), B = H.base, T = H.top, k = (T - B) / 1850, o = (P.seed % 9973) * 0.731, sd = 17 + (P.seed % 89);
  const R = mulberry(P.seed), px = (R() - 0.5) * 1200, fside = R() < 0.5 ? -1 : 1;
  const massif = (x, z, b0) => {
    const t = clamp((z + 2700) / 5700, 0, 1);
    let base = b0 + (T - b0) * Math.pow(1 - t, 1.6);
    if (z < -2700) base = T - (-2700 - z) * 0.55 * Math.max(0.4, k);
    const cx = px * (1 - t), wid = 1300 + 1900 * t, lat = Math.exp(-Math.pow(x - cx, 2) / (2 * wid * wid));
    let h = b0 + (base - b0) * (0.42 + 0.58 * lat);
    const amp = (210 * Math.pow(1 - t, 0.7) + (z < -2700 ? 120 : 0)) * k;
    const w1 = 1 - Math.abs(Math.sin((x + 380 * vnoise(z / 900 + 3 + o, 7)) / 430)), w2 = 1 - Math.abs(Math.sin((x * 0.6 + z * 0.15 + 250 * vnoise(z / 700 + o, 3)) / 260));
    h += amp * (0.7 * w1 * w1 + 0.3 * w2 * w2) - amp * 0.4;
    return h + (sfbm(x + o, z - o, 4, 1 / 140) - 0.5) * 22 * (0.4 + 0.6 * (1 - t));
  };
  const far = (x, z, w) => backdrop(x + o * 3, z - o * 2, sd) * w;
  const shapes = {
    alpine: (x, z) => massif(x, z, B) + far(x, z, 0.9 * Math.max(0.5, k) * smooth(4200, 9000, Math.hypot(x, z + 600))),
    fjord: (x, z) => {
      // Fjellet går rett ned i sjøen foran landsbyen, og en fjordarm skjærer inn på den ene sida
      let h = massif(x, z, 12) + far(x, z, 0.75 * smooth(4200, 9000, Math.hypot(x, z + 600)));
      const shore = 3180 + 220 * Math.sin(x / 900 + o) + 120 * vnoise(x / 400 + o, 2);
      h = sblend(h, -40 - (z - shore) * 0.06, z, shore, 140);
      const fx = fside * (2700 + 300 * Math.sin(z / 1300 + o)), fj = Math.exp(-Math.pow((x - fx) / 460, 2)) * smooth(-1800, 600, z);
      return lerp(h, -45, clamp(fj * 1.15, 0, 1));
    },
    volcano: (x, z) => {
      const cz = -1200, r = Math.hypot(x - px * 0.3, z - cz), a = Math.atan2(z - cz, x - px * 0.3), Rr = 5400;
      let h = B + (T - B) * Math.pow(clamp(1 - r / Rr, 0, 1), 1.7);
      h -= (T - B) * 0.08 * (1 - smooth(110, 420, r));
      h += (T - B) * 0.035 * (1 - Math.abs(Math.sin(a * 9 + 2.2 * vnoise(r / 700 + o, 3)))) * smooth(300, 1500, r) * (1 - smooth(3600, 5200, r));
      h += (sfbm(x + o, z, 4, 1 / 160) - 0.5) * 24;
      return h + far(x, z, 0.65 * smooth(7000, 15000, Math.hypot(x, z + 600)));
    },
    hills: (x, z) => {
      const t = clamp((z + 3500) / 6800, 0, 1);
      let h = B + (T - B) * (0.55 * Math.pow(1 - t, 1.2) + 0.45 * sfbm(x * 0.6 + o, z * 0.6 - o, 3, 1 / 2600));
      h += (sridge(x + o, z, 3, 1 / 1800) - 0.5) * (T - B) * 0.25;
      h += (sfbm(x, z + o, 4, 1 / 150) - 0.5) * 14;
      return h + far(x, z, 0.32 * smooth(6000, 12000, Math.hypot(x, z)));
    },
  };
  const f = shapes[P.shape] || shapes.alpine;
  return { lat: P.lat, lon: P.lon, treeLine: P.tl || genTreeLine(P.lat), dense: !!P.dense, h: f, clear: (x, z) => z > 2850 && z < 3350 && Math.abs(x) < 700, base: B, top: T };
}
const fmtLat = (lat, lon) => `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}° ${lon >= 0 ? 'E' : 'W'}`;
// Regionen for et laget fjell: klimaet følger stedet
function genRegion(P) {
  const D = genDef(P), a = Math.abs(P.lat), names = genNames(P.seed, P.shape);
  const dst = P.lat > 35 && P.lon > -12 && P.lon < 45 ? 'eu' : P.lat > 25 && P.lon < -50 && P.lon > -170 ? 'us' : '';
  const R = {
    id: 'gen', name: (P.name || names.peaks[0]).slice(0, 24), tag: 'Made up · ' + fmtLat(P.lat, P.lon), synth: 'gen', gen: Object.assign({}, P), names, demand: 1,
    clim: { snow: Math.round(D.base - 200), tz: clamp(Math.round(P.lon / 15), -11, 12), dst, aurora: a >= 63 },
    sub: `${GEN_SHAPES[P.shape].name} made up for ${fmtLat(P.lat, P.lon)}. Village at ${D.base} m, top at about ${D.top} m.`,
    intro: `You are building on a made-up ${GEN_SHAPES[P.shape].name.toLowerCase()} at ${fmtLat(P.lat, P.lon)}.`,
    hint: `Build lifts from ${names.place} up the mountain. The sun, daylight and tree line follow the place you picked.`,
  };
  const i = REGIONS.findIndex(r => r.id === 'gen'); if (i >= 0) REGIONS[i] = R; else REGIONS.push(R);
  return R;
}
// Et lagret anlegg på et laget fjell: lag regionen igjen fra oppskriften i lagringen
function genRestore(save) {
  const s = save || readLocal('gen');
  if (s && s.gen && s.gen.shape) return genRegion(s.gen);
  return REGIONS.find(r => r.id === 'gen') || null;
}

/* ---------- Velgeren: verdenskart, forhåndsvisning og form ---------- */
const genSeedAt = (lat, lon) => (Math.abs(Math.round(lat * 10) * 7349 + Math.round(lon * 10) * 3571) % 99991) + 1;
// Korteste dag på stedet (timer), eller mørketid
function winterDay(lat) { const c = Math.tan(Math.min(89, Math.abs(lat)) * DEG) * Math.tan(23.44 * DEG); return c >= 1 ? 0 : 2 * Math.acos(c) / DEG / 15; }
function drawWorld(cv, P) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, X = lon => (lon + 180) / 360 * W, Y = lat => (90 - lat) / 180 * H;
  const sea = '#0C1A29', land = '#24384A', grid = 'rgba(160,200,245,.08)';
  c.fillStyle = sea; c.fillRect(0, 0, W, H);
  c.strokeStyle = grid; c.lineWidth = 1;
  for (let lo = -150; lo <= 150; lo += 30) { c.beginPath(); c.moveTo(X(lo), 0); c.lineTo(X(lo), H); c.stroke(); }
  for (let la = -60; la <= 60; la += 30) { c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); c.stroke(); }
  // Polarsirklene: nord for dem er det mørketid midt på vinteren
  c.setLineDash([6, 6]); c.strokeStyle = 'rgba(91,227,160,.28)';
  for (const la of [66.56, -66.56]) { c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(W, Y(la)); c.stroke(); }
  c.setLineDash([]);
  const path = (R, sh) => R.forEach(([lo, la], i) => i ? c.lineTo(X(lo + sh), Y(la)) : c.moveTo(X(lo + sh), Y(la)));
  c.fillStyle = land;
  for (const R of landRings()) {
    const mx = Math.max(...R.map(q => q[0])), mn = Math.min(...R.map(q => q[0])), shifts = [0]; if (mx > 180) shifts.push(-360); if (mn < -180) shifts.push(360);
    for (const sh of shifts) { c.beginPath(); path(R, sh); c.closePath(); c.fill(); }
  }
  // Fjellområdene som et svakt lysere felt på land
  c.save(); c.beginPath();
  for (const R of landRings()) {
    const mx = Math.max(...R.map(q => q[0])), mn = Math.min(...R.map(q => q[0])), shifts = [0]; if (mx > 180) shifts.push(-360); if (mn < -180) shifts.push(360);
    for (const sh of shifts) { path(R, sh); c.closePath(); }
  }
  c.clip();
  // Myke felt, ikke firkanter: en ellipse som tones ut mot kanten
  for (const b of GEN_BELTS) {
    const cx = X((b[2] + b[3]) / 2), cy = Y((b[0] + b[1]) / 2), rx = (X(b[3]) - X(b[2])) / 2 + 6, ry = (Y(b[0]) - Y(b[1])) / 2 + 6;
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(170,210,240,${0.12 + 0.2 * b[4]})`); g.addColorStop(0.7, `rgba(170,210,240,${0.06 + 0.1 * b[4]})`); g.addColorStop(1, 'rgba(170,210,240,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
  if (P) {
    const x = X(P.lon), y = Y(P.lat);
    c.strokeStyle = 'rgba(93,192,250,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    c.fillStyle = '#5DC0FA'; c.strokeStyle = '#04121F'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#04121F'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill();
  }
}
// Forhåndsvisning av kartet, 9 x 9 km sett ovenfra med skyggelegging fra nordvest
function drawGenPreview(cv, P) {
  const D = genDef(P), n = 112, c = cv.getContext('2d'), img = c.createImageData(n, n), hs = new Float32Array(n * n), st = S / (n - 1);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) hs[i * n + j] = D.h(j * st - HALF, i * st - HALF);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = i * n + j, h = hs[k], hx = hs[i * n + Math.min(n - 1, j + 1)] - hs[i * n + Math.max(0, j - 1)], hz = hs[Math.min(n - 1, i + 1) * n + j] - hs[Math.max(0, i - 1) * n + j];
    const sl = Math.hypot(hx, hz) / (2 * st), shade = clamp(0.78 - (hx + hz) / (2 * st) * 0.9, 0.35, 1.25);
    let r, g, b;
    if (h < 0.8) { const d = clamp(-h / 60, 0, 1); r = 22 - 8 * d; g = 66 - 20 * d; b = 98 - 18 * d; }
    else if (sl > 0.95) { r = 120; g = 124; b = 128; }
    else if (h < D.treeLine - 60) { r = 46; g = 88; b = 66; }
    else { r = 226; g = 233; b = 238; }
    const sh = h < 0.8 ? 1 : shade;
    img.data[k * 4] = clamp(r * sh, 0, 255); img.data[k * 4 + 1] = clamp(g * sh, 0, 255); img.data[k * 4 + 2] = clamp(b * sh, 0, 255); img.data[k * 4 + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = n; tmp.getContext('2d').putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, cv.width, cv.height);
  // Landsbyen
  let pz = 3250; while (pz > 1500 && D.h(0, pz) < 10) pz -= 25;
  const vx = (0 + HALF) / S * cv.width, vy = (pz + HALF) / S * cv.height;
  c.fillStyle = '#F0B94C'; c.strokeStyle = '#13212B'; c.lineWidth = 2; c.beginPath(); c.arc(vx, vy, 5, 0, TAU); c.fill(); c.stroke();
  return D;
}
function genInfoHTML(P, S0, D) {
  if (!S0.land) return `<p class="gm-where"><b>${fmtLat(P.lat, P.lon)}</b></p><div class="warnbox">That’s open sea. Pick a spot on land.</div>`;
  const tags = [S0.coast ? 'By the coast' : 'Inland', S0.belt ? 'Mountain area' : null, S0.volc ? 'Volcanic' : null].filter(Boolean).join(' · ');
  const wd = winterDay(P.lat), dark = wd < 0.5 ? `Polar night in ${P.lat >= 0 ? 'December' : 'June'}` : `${NF1.format(wd)} h of daylight on the shortest day`;
  return `<p class="gm-where"><b>${fmtLat(P.lat, P.lon)}</b><span>${tags}</span></p>
    <dl class="kv"><dt>Village</dt><dd>${fmtM(D.base)}</dd><dt>Top</dt><dd>about ${fmtM(D.top)}</dd><dt>Tree line</dt><dd>${D.treeLine > 50 ? 'about ' + fmtM(Math.round(D.treeLine / 50) * 50) : 'no trees'}</dd><dt>Winter</dt><dd>${dark}</dd>${Math.abs(P.lat) >= 63 ? '<dt>Sky</dt><dd>Northern lights</dd>' : ''}</dl>`;
}
function showGenMap(help) {
  const sv = readLocal('gen'), old = sv && sv.gen;
  let P = old ? Object.assign({}, old) : { lat: 61.6, lon: 6.9, seed: genSeedAt(61.6, 6.9), shape: 'fjord', name: '' }, named = !!(old && old.name);
  const html = `<div class="card genmap" role="dialog" aria-modal="true" aria-label="Make a mountain"><div class="hero" style="background:radial-gradient(110% 90% at 10% -10%,rgba(91,227,160,.34),transparent 55%),radial-gradient(90% 80% at 95% 0%,rgba(93,192,250,.3),transparent 60%),var(--night)">
    <div class="eyebrow">Anywhere in the world</div><h1>Make a mountain</h1>
    <p class="lede">Pick a spot on the map. The game makes up a mountain that fits the place. The sun, the polar night, the tree line and the snow follow where you pick.</p></div>
    <div class="body"><div class="btnrow"><button class="btn" data-m="back">← Choose a map</button></div>
    <div class="gm-grid"><div class="gm-map"><canvas id="gm-world" width="1440" height="720" role="img" aria-label="World map. Click a spot on land."></canvas><p class="muted gm-legend"><i class="lg-belt"></i>Mountain areas <i class="lg-arc"></i>Polar circles</p></div>
    <div class="gm-side"><canvas id="gm-prev" width="224" height="224" role="img" aria-label="Preview of the mountain from above"></canvas><div id="gm-info"></div>
      <div class="gm-shapes" role="radiogroup" aria-label="Shape" id="gm-shapes"></div>
      <label class="avname"><span>Name</span><input type="text" id="gm-name" maxlength="24"></label>
      ${old ? `<p class="muted gm-warn">This replaces your resort on ${esc(genRestore(sv) ? REGIONS.find(r => r.id === 'gen').name : 'your mountain')}.</p>` : ''}
      <div class="btnrow"><button class="btn pri" data-m="build" data-primary id="gm-build">Build here</button><button class="btn" type="button" id="gm-dice">Another mountain</button></div>
      <p class="muted gm-note">The heights are made up from a formula, not real map data. The same spot always gives the same mountain.</p></div></div></div></div>`;
  showModal(html, m => {
    if (m === 'back') { showIntro(help, 'tycoon'); return; }
    if (m === 'build' && onLand(P.lat, P.lon)) { P.name = ($('gm-name').value || '').trim().slice(0, 24); genRegion(P); chooseRegion('gen', false, true); }
  });
  const M = $('modal'), world = $('gm-world'), prev = $('gm-prev'), name = $('gm-name');
  const redraw = (sug) => {
    const S0 = genSuggest(P.lat, P.lon);
    if (sug) P.shape = S0.shape;
    drawWorld(world, P);
    const D = S0.land ? drawGenPreview(prev, P) : (prev.getContext('2d').clearRect(0, 0, prev.width, prev.height), genDef(P));
    $('gm-info').innerHTML = genInfoHTML(P, S0, D);
    $('gm-shapes').innerHTML = Object.entries(GEN_SHAPES).map(([k, G0]) => `<button type="button" class="avchip gm-shape${P.shape === k ? ' on' : ''}" data-shape="${k}" role="radio" aria-checked="${P.shape === k}" title="${esc(G0.desc)}"><span>${esc(G0.name)}</span>${k === S0.shape ? '<small>Fits here</small>' : ''}</button>`).join('');
    if (!named) name.value = genNames(P.seed, P.shape).peaks[0];
    const b = $('gm-build'); b.disabled = !S0.land;
  };
  const pick = e => {
    // Innenfor kanten på lerretet, så klikket treffer der du peker
    const r = world.getBoundingClientRect(), fx = (e.clientX - r.left - world.clientLeft) / world.clientWidth, fy = (e.clientY - r.top - world.clientTop) / world.clientHeight;
    let lon = clamp(fx * 360 - 180, -179.9, 179.9), lat = clamp(90 - fy * 180, -75, 78);
    // Kystlinja er grov: et klikk rett utenfor kysten flyttes til nærmeste land
    if (!onLand(lat, lon)) {
      found: for (let rr = 0.15; rr <= 1.2; rr += 0.15) for (let k = 0; k < 24; k++) {
        const a = k / 24 * TAU, la = lat + Math.sin(a) * rr, lo = wrapLon(lon + Math.cos(a) * rr / Math.max(0.2, Math.cos(lat * DEG)));
        if (onLand(la, lo)) { lat = la; lon = lo; break found; }
      }
    }
    P.lat = Math.round(lat * 10) / 10; P.lon = Math.round(lon * 10) / 10;
    if (!onLand(P.lat, P.lon) && onLand(lat, lon)) { P.lat = lat; P.lon = lon; }
    P.seed = genSeedAt(P.lat, P.lon); redraw(true);
  };
  world.addEventListener('click', pick);
  M.querySelector('#gm-shapes').addEventListener('click', e => { const b = e.target.closest('[data-shape]'); if (!b) return; P.shape = b.dataset.shape; redraw(false); });
  $('gm-dice').addEventListener('click', () => { P.seed = (P.seed * 48271) % 99991 + 1; redraw(false); });
  name.addEventListener('input', () => { named = name.value.trim().length > 0; });
  if (named) name.value = old.name;
  redraw(false);
}
