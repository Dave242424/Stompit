/* ================= Stomp Mountain: hele fjellet ================= */
// Ett stort fjell med alt: topp og nordvegg for frikjøring, bre, Sun Bowl, midtstasjon, Stomp Park med slopestyle,
// big air ned mot landsbyen, skog med cruisere og skicross, rennarena med hoppbakke, og landsbyen nede i dalen.
// Terrenget er mountainH i synth.js. Her er alt som bygges på det. Hver ting ligger der terrenget passer for den:
// løypene er myke, naturlige linjer med få svinger (fargen blir det terrenget gir på det bratteste 40 m-stykket),
// og heisene går fra der løypene samles og opp til skuldrer og skar.
const MTN = {
  region: 'stompmountain',
  peaks: [['Stomp Peak', 7, -1401, 2696], ['East Tower', 2204, -1458, 2470], ['West Horn', -1965, -1458, 2381]],
  // Heiser: navn, type, bunn, topp
  lifts: [
    ['Village Gondola', 'gondola', [230, 3470], [240, 960]],
    ['Summit Tram', 'tram', [210, 850], [40, -1390]],
    ['Sun Bowl Express', 'chair6', [1420, 380], [1480, -1320]],
    ['Glacier T-bar', 'tbar', [1962, -2073], [1537, -1350]],
    ['North Face Chair', 'chair', [-2120, -2820], [-2280, -1400]],
    ['Park Express', 'chair6', [-1488, 2317], [-1059, 776]],
    ['Park Chair', 'chair6', [-2134, 1420], [-2134, 588]],
    ['Big Air T-bar', 'tbar', [-1426, 3329], [-1599, 2794]],
    ['Race Chair', 'chair', [1986, 3369], [1709, 1312]],
    ['Forest Chair', 'chair', [1330, 2680], [960, 1260]],
    ['Cross T-bar', 'tbar', [-150, 3043], [-446, 2138]],
    ['Carpets', 'carpet', [689, 3381], [568, 3311]],
  ],
  // Løyper: navn, farge slik spillet regner den ut (g grønn, b blå, r rød, k svart, p park), bredde, punkter x,z,x,z ...
  pistes: {
  summit: ['Summit Run', 'r', 44, [20,-1350,3,-1350,-20,-1350,-46,-1350,-76,-1350,-109,-1350,-144,-1350,-179,-1350,-216,-1350,-252,-1350,-287,-1349,-320,-1348,-351,-1347,-378,-1345,-401,-1343,-420,-1340,-473,-1327,-482,-1307,-460,-1260,-450,-1245,-436,-1232,-419,-1218,-399,-1204,-377,-1189,-354,-1172,-331,-1152,-308,-1129,-285,-1102,-265,-1071,-247,-1033,-231,-990,-220,-940,-217,-920,-215,-898,-213,-875,-211,-851,-211,-826,-210,-800,-210,-772,-211,-744,-212,-715,-213,-685,-214,-654,-216,-623,-218,-591,-220,-559,-222,-526,-224,-492,-226,-459,-228,-425,-230,-391,-232,-357,-234,-323,-236,-289,-237,-255,-239,-221,-239,-188,-240,-155,-240,-122,-240,-90,-240,-59,-239,-28,-237,2,-235,32,-232,60,-229,88,-225,114,-220,140,-212,173,-203,207,-193,240,-182,273,-169,306,-156,338,-141,370,-126,402,-110,433,-94,464,-78,494,-61,524,-44,553,-26,582,-9,609,8,636,24,662,40,687,56,711,71,734,86,755,99,776,112,795,123,814,133,830,142,846,150,860]],
  westridge: ['West Ridge', 'r', 40, [-2280,-1380,-2264,-1371,-2242,-1361,-2216,-1349,-2187,-1335,-2156,-1320,-2125,-1303,-2094,-1285,-2066,-1265,-2041,-1243,-2020,-1220,-2004,-1198,-1988,-1174,-1972,-1149,-1958,-1123,-1945,-1096,-1934,-1067,-1925,-1036,-1919,-1005,-1916,-971,-1916,-936,-1920,-900,-1925,-877,-1933,-853,-1942,-828,-1954,-802,-1968,-776,-1983,-749,-1998,-721,-2015,-693,-2032,-664,-2049,-636,-2066,-606,-2082,-577,-2097,-548,-2111,-518,-2124,-488,-2135,-459,-2144,-429,-2150,-400,-2156,-371,-2162,-341,-2169,-312,-2176,-282,-2183,-253,-2189,-223,-2195,-193,-2199,-162,-2202,-132,-2203,-101,-2201,-71,-2197,-40,-2191,-9,-2180,23,-2167,54,-2149,86,-2127,118,-2100,150,-2086,165,-2069,181,-2051,197,-2032,213,-2011,230,-1988,247,-1965,264,-1940,281,-1914,299,-1886,317,-1858,335,-1830,353,-1800,371,-1770,390,-1739,408,-1708,426,-1676,444,-1645,463,-1613,480,-1581,498,-1549,516,-1517,533,-1486,550,-1455,567,-1424,584,-1394,600,-1365,615,-1336,631,-1309,645,-1282,660,-1256,673,-1232,687,-1208,699,-1186,711,-1166,722,-1147,733,-1129,743,-1114,752,-1100,760]],
  parkaccess: ['West Link', 'b', 30, [150,880,122,897,106,906,92,914,74,923,51,934,23,940,-11,940,-44,934,-78,923,-99,914,-129,901,-149,892,-172,882,-199,868,-230,850,-251,836,-276,819,-302,801,-329,782,-355,763,-379,746,-399,732,-434,708,-459,691,-481,676,-510,657,-534,642,-556,629,-575,618,-605,602,-631,591,-654,584,-672,580,-688,580,-716,593,-735,604,-759,619,-778,632,-800,649,-832,672,-851,686,-876,704,-902,724,-929,744,-954,763,-975,779,-990,790]],
  midlink: ['Mid Link', 'b', 36, [320,900,335,908,358,899,389,885,430,865,452,854,477,842,504,828,532,814,560,800,586,787,610,775,639,760,666,746,691,733,714,722,734,711,761,696,782,685,801,674,826,659,846,644,851,632,880,610,898,600,921,588,948,574,978,560,1009,545,1039,530,1068,515,1094,503,1116,492,1154,474,1183,460,1206,449,1228,439,1264,424,1292,413,1318,405,1344,400,1375,399,1400,400]],
  bowl: ['Sun Bowl', 'k', 50, [1500,-1290,1506,-1274,1514,-1254,1524,-1232,1535,-1206,1547,-1178,1559,-1148,1571,-1117,1583,-1084,1594,-1051,1604,-1017,1613,-983,1620,-950,1624,-923,1628,-896,1632,-868,1635,-839,1638,-810,1640,-780,1642,-750,1643,-720,1644,-689,1644,-658,1644,-626,1644,-595,1643,-563,1642,-532,1640,-500,1638,-472,1635,-443,1632,-413,1629,-383,1625,-352,1621,-322,1616,-291,1611,-260,1606,-229,1601,-198,1595,-168,1590,-138,1584,-109,1578,-80,1572,-53,1566,-26,1560,0,1552,33,1542,67,1533,100,1522,133,1511,165,1500,196,1490,226,1479,254,1469,280,1460,304,1452,326,1445,344,1440,360]],
  bumps: ['Bowl Bumps', 'k', 30, [1420,-1270,1406,-1258,1387,-1243,1364,-1226,1339,-1206,1314,-1184,1290,-1158,1268,-1130,1250,-1100,1240,-1078,1231,-1054,1222,-1029,1214,-1003,1206,-975,1199,-946,1194,-917,1188,-886,1185,-855,1182,-824,1180,-792,1180,-760,1181,-734,1183,-707,1186,-680,1190,-652,1194,-623,1199,-594,1205,-565,1211,-536,1218,-506,1225,-477,1232,-447,1239,-417,1246,-388,1253,-359,1260,-330,1267,-300,1275,-269,1283,-237,1292,-204,1302,-171,1311,-137,1320,-104,1330,-72,1339,-41,1347,-12,1356,16,1363,42,1370,64,1375,84,1380,100]],
  glacier: ['Glacier Run', 'b', 44, [1530,-1380,1535,-1397,1542,-1419,1550,-1445,1559,-1474,1568,-1506,1579,-1538,1589,-1570,1600,-1600,1609,-1627,1617,-1654,1626,-1682,1634,-1710,1644,-1739,1654,-1767,1667,-1795,1682,-1823,1700,-1850,1718,-1873,1740,-1896,1764,-1920,1790,-1945,1818,-1969,1845,-1992,1871,-2014,1896,-2034,1918,-2052,1936,-2068,1950,-2080]],
  valley: ['Valley Run', 'g', 30, [-380,-2950,-393,-2959,-415,-2972,-464,-2982,-485,-2984,-511,-2985,-539,-2987,-571,-2988,-604,-2989,-638,-2990,-672,-2991,-706,-2991,-738,-2991,-769,-2991,-796,-2990,-830,-2989,-860,-2988,-889,-2986,-917,-2984,-944,-2980,-971,-2976,-1000,-2970,-1031,-2962,-1058,-2954,-1086,-2944,-1115,-2932,-1144,-2919,-1174,-2906,-1204,-2893,-1233,-2880,-1262,-2868,-1289,-2858,-1314,-2849,-1348,-2839,-1380,-2832,-1411,-2826,-1440,-2821,-1467,-2817,-1494,-2814,-1520,-2812,-1552,-2809,-1579,-2808,-1605,-2809,-1634,-2811,-1670,-2816,-1695,-2820,-1723,-2826,-1753,-2833,-1785,-2840,-1817,-2848,-1848,-2855,-1878,-2861,-1905,-2866,-1929,-2870,-1972,-2873,-2006,-2871,-2034,-2867,-2058,-2862,-2097,-2846,-2120,-2830]],
  bowlvalley: ['Bowl Valley', 'r', 40, [1420,400,1420,416,1420,433,1420,451,1420,470,1420,491,1420,513,1420,536,1420,560,1420,585,1420,611,1420,639,1420,666,1420,695,1420,725,1420,755,1420,786,1420,818,1420,850,1420,883,1420,917,1420,951,1420,985,1420,1020,1419,1055,1419,1090,1419,1126,1419,1162,1419,1198,1419,1234,1419,1270,1419,1306,1419,1342,1419,1378,1419,1414,1419,1450,1419,1485,1419,1521,1419,1556,1419,1590,1419,1624,1419,1658,1419,1691,1419,1724,1419,1756,1419,1788,1419,1819,1419,1849,1419,1878,1419,1907,1420,1934,1420,1961,1420,1987,1420,2012,1420,2035,1420,2058,1420,2080,1420,2100,1421,2159,1422,2212,1423,2260,1425,2302,1427,2340,1430,2374,1432,2404,1434,2432,1436,2456,1438,2479,1439,2500,1440,2520,1441,2540,1440,2560,1439,2580,1437,2602,1434,2625,1430,2650,1424,2681,1416,2712,1406,2741,1396,2770,1385,2798,1373,2825,1360,2852,1346,2878,1333,2904,1319,2929,1304,2954,1290,2978,1276,3002,1263,3026,1250,3050,1233,3080,1216,3110,1197,3141,1177,3171,1158,3201,1139,3230,1120,3257,1103,3283,1086,3306,1072,3327,1060,3345,1050,3360]],
  cruiser: ['Timber Run', 'k', 42, [330,960,323,975,317,992,308,1010,300,1029,289,1050,276,1071,261,1093,245,1115,228,1139,212,1165,199,1192,188,1223,178,1254,167,1286,154,1318,139,1349,124,1380,109,1412,94,1444,79,1476,64,1508,49,1541,35,1573,22,1605,8,1637,-4,1669,-17,1700,-28,1730,-39,1761,-49,1790,-58,1819,-66,1847,-74,1874,-80,1900,-87,1932,-93,1964,-99,1995,-103,2027,-107,2058,-111,2089,-114,2119,-116,2150,-118,2180,-119,2210,-119,2240,-119,2270,-119,2299,-117,2328,-116,2358,-114,2387,-111,2416,-108,2444,-104,2473,-100,2502,-96,2530,-91,2559,-85,2587,-80,2615,-73,2644,-67,2672,-60,2700,-52,2729,-43,2758,-33,2787,-22,2818,-9,2848,4,2879,18,2910,33,2941,48,2973,64,3004,80,3034,96,3065,113,3095,130,3125,145,3155,160,3183,174,3213,189,3239,203,3266,218,3290,233,3313,248,3334,261,3354,273,3373,284,3390,293,3406,300,3420]],
  home: ['Long Way Home', 'r', 22, [300,1000,299,1017,297,1037,295,1061,292,1089,289,1118,286,1149,284,1182,284,1216,285,1250,287,1284,292,1318,300,1350,308,1374,316,1397,326,1421,337,1445,349,1469,362,1494,376,1518,390,1543,405,1568,421,1594,436,1620,453,1647,469,1674,486,1702,503,1731,520,1760,534,1783,549,1805,565,1828,583,1850,601,1873,620,1896,640,1919,660,1942,680,1966,699,1990,718,2015,737,2040,754,2066,771,2092,786,2119,800,2147,813,2176,823,2205,831,2236,837,2267,840,2300,841,2325,840,2351,839,2378,836,2406,832,2435,828,2465,822,2496,816,2527,809,2559,801,2592,793,2624,784,2657,774,2690,764,2723,753,2756,743,2789,732,2822,720,2854,709,2886,698,2917,686,2947,674,2976,663,3005,652,3032,641,3058,630,3083,620,3107,610,3129,600,3150,580,3189,558,3224,534,3256,510,3285,485,3310,460,3333,435,3353,411,3371,387,3388,366,3402,346,3415,328,3428,312,3439,300,3450]],
  forestred: ['Rollercoaster', 'r', 36, [960,1280,960,1297,957,1316,957,1338,962,1363,968,1390,974,1419,980,1450,986,1483,993,1516,1000,1550,1007,1586,1015,1621,1025,1657,1035,1692,1047,1728,1057,1762,1066,1796,1072,1829,1079,1860,1085,1890,1091,1917,1096,1943,1101,1966,1110,2009,1118,2048,1126,2083,1133,2114,1139,2142,1145,2168,1150,2193,1156,2215,1161,2237,1166,2259,1171,2281,1180,2319,1188,2351,1196,2380,1203,2406,1210,2430,1217,2454,1228,2488,1238,2517,1249,2544,1262,2570,1279,2596,1299,2622,1317,2644,1330,2660]],
  forestexp: ['Forest Express', 'k', 44, [975,1280,984,1294,994,1309,1007,1326,1021,1345,1036,1365,1052,1386,1070,1409,1088,1433,1106,1458,1125,1484,1144,1511,1163,1539,1182,1568,1200,1598,1218,1628,1235,1659,1251,1690,1265,1722,1279,1755,1290,1787,1300,1820,1306,1846,1312,1873,1317,1901,1322,1932,1325,1963,1329,1995,1332,2029,1335,2063,1337,2097,1339,2132,1340,2168,1341,2203,1342,2239,1343,2274,1343,2309,1344,2343,1344,2377,1344,2410,1344,2442,1344,2472,1343,2502,1343,2530,1343,2557,1343,2581,1344,2604,1344,2625,1344,2644,1345,2660]],
  nursery: ['Nursery', 'g', 40, [580,3290,701,3360]],
  // Den gamle parklinja er en vanlig løype nå: fra West Ridge og Park Express ned mot Big Air
  westvalley: ['West Valley', 'b', 50, [-1010,800,-1014,817,-1020,838,-1026,863,-1033,891,-1041,921,-1049,953,-1057,986,-1066,1020,-1075,1054,-1083,1088,-1092,1120,-1100,1150,-1108,1179,-1116,1208,-1124,1238,-1133,1267,-1141,1296,-1149,1325,-1158,1354,-1166,1383,-1175,1412,-1183,1442,-1192,1471,-1200,1500,-1208,1529,-1216,1557,-1224,1585,-1233,1613,-1241,1641,-1249,1669,-1257,1698,-1265,1727,-1274,1756,-1282,1786,-1291,1818,-1300,1850,-1308,1878,-1316,1908,-1325,1939,-1334,1972,-1343,2006,-1352,2041,-1362,2075,-1371,2109,-1380,2141,-1388,2173,-1396,2202,-1403,2229,-1410,2253,-1415,2273,-1420,2290]],
  // Stomp Park: rett ned fallinja på vestsida, der fjellet er formet for løypa (MTN_PARK i synth.js)
  park: ['Stomp Park', 'p', 90, [-2080,600,-2080,625,-2080,650,-2079,675,-2079,700,-2079,725,-2079,750,-2079,775,-2079,800,-2078,825,-2078,850,-2078,875,-2078,900,-2078,925,-2077,950,-2077,975,-2077,1000,-2077,1025,-2077,1050,-2076,1075,-2076,1100,-2076,1125,-2076,1150,-2076,1175,-2076,1200,-2075,1225,-2075,1250,-2075,1275,-2075,1300,-2075,1325,-2074,1350,-2074,1375,-2074,1389]],
  parkdrop: ['Park Drop', 'r', 34, [-2069,181,-2070,202,-2071,231,-2072,265,-2073,300,-2074,328,-2075,358,-2076,390,-2077,420,-2078,450,-2079,480,-2079,512,-2079,542,-2080,568,-2080,586]],
  // Park Exit: fra bunnen av parken ned langs vestsida av Park Express til bunnstasjonen (heisen opp, eller videre mot Big Air)
  parkexit: ['Park Exit', 'k', 36, [-2074,1396,-2072,1412,-2068,1437,-2055,1470,-2044,1490,-2030,1513,-2014,1538,-1997,1565,-1979,1592,-1960,1620,-1945,1641,-1930,1663,-1913,1685,-1897,1708,-1880,1731,-1863,1754,-1846,1777,-1830,1800,-1814,1823,-1799,1845,-1783,1868,-1768,1891,-1753,1914,-1738,1936,-1724,1958,-1710,1980,-1694,2004,-1679,2028,-1664,2052,-1649,2076,-1635,2098,-1622,2120,-1610,2140,-1594,2167,-1580,2192,-1568,2216,-1556,2237,-1545,2255,-1521,2287,-1505,2305]],
  cross: ['Ski Cross', 'b', 26, [-420,2150,-414,2168,-406,2192,-397,2220,-386,2251,-375,2284,-363,2319,-352,2354,-340,2388,-330,2420,-321,2448,-312,2475,-303,2503,-294,2530,-286,2558,-277,2586,-268,2614,-259,2643,-249,2671,-240,2700,-231,2728,-221,2757,-211,2788,-200,2820,-190,2852,-179,2883,-169,2912,-160,2939,-152,2963,-145,2984,-140,3000]],
  downhill: ['Stomp Downhill', 'k', 40, [120,-1380,133,-1369,148,-1356,165,-1342,185,-1326,206,-1309,228,-1291,252,-1271,277,-1251,303,-1229,329,-1206,355,-1182,381,-1157,407,-1132,432,-1105,456,-1077,479,-1049,500,-1020,514,-999,528,-976,541,-953,554,-929,566,-904,578,-879,589,-853,601,-826,612,-799,623,-771,635,-743,646,-715,658,-687,670,-658,682,-629,695,-601,708,-572,722,-544,736,-516,751,-488,767,-460,784,-433,801,-406,820,-380,837,-358,855,-336,874,-314,895,-292,916,-269,938,-247,960,-225,983,-203,1007,-182,1031,-160,1055,-138,1080,-116,1104,-94,1129,-73,1153,-51,1178,-30,1202,-8,1225,13,1248,34,1271,55,1293,76,1314,97,1334,118,1354,139,1372,159,1389,180,1405,200,1420,220,1440,251,1459,281,1475,311,1489,341,1501,370,1512,399,1522,427,1530,456,1538,484,1545,512,1551,541,1557,569,1564,597,1570,626,1576,655,1583,685,1591,715,1600,745,1608,773,1617,800,1625,828,1633,855,1641,883,1648,911,1656,939,1664,967,1672,996,1679,1024,1687,1053,1695,1082,1702,1111,1710,1140,1717,1170,1724,1199,1732,1230,1739,1260,1747,1291,1754,1322,1760,1350,1767,1378,1773,1406,1780,1436,1786,1465,1793,1495,1799,1525,1806,1556,1812,1586,1819,1617,1825,1648,1831,1679,1838,1709,1844,1740,1850,1770,1856,1800,1862,1830,1868,1859,1874,1888,1879,1916,1885,1944,1891,1972,1896,1998,1903,2031,1909,2064,1916,2096,1922,2128,1929,2159,1935,2190,1941,2220,1947,2250,1952,2280,1958,2309,1964,2337,1969,2365,1974,2393,1979,2420,1985,2447,1989,2473,1994,2499,1999,2524,2005,2558,2011,2592,2017,2624,2023,2656,2028,2686,2034,2716,2039,2745,2043,2773,2048,2801,2052,2827,2056,2853,2060,2878,2063,2903,2068,2941,2073,2976,2076,3009,2080,3041,2082,3070,2084,3099,2084,3127,2084,3154,2081,3191,2075,3228,2068,3263,2061,3294,2054,3321,2050,3340]],
  gs: ['Giant Slalom', 'r', 40, [1650,1342,1650,1358,1651,1378,1656,1400,1663,1425,1671,1451,1680,1480,1689,1510,1698,1542,1706,1574,1714,1607,1722,1641,1728,1674,1733,1708,1738,1740,1743,1772,1746,1802,1747,1830,1746,1858,1743,1887,1738,1915,1732,1944,1722,1974,1711,2003,1700,2033,1690,2062,1679,2092,1669,2122,1660,2152,1652,2182,1646,2211,1642,2241,1640,2270,1640,2300,1643,2328,1647,2355,1653,2383,1661,2410,1669,2438,1679,2466,1690,2493,1702,2521,1714,2548,1726,2576,1739,2603,1752,2631,1764,2659,1777,2687,1789,2715,1800,2743,1811,2772,1820,2800,1829,2830,1838,2860,1847,2893,1856,2926,1866,2960,1875,2994,1884,3028,1893,3063,1901,3096,1910,3129,1918,3161,1925,3192,1932,3220,1939,3247,1945,3272,1951,3294,1956,3314,1960,3330]],
  slalom: ['Slalom', 'r', 34, [2100,2620,2097,2639,2092,2664,2086,2694,2080,2728,2073,2764,2067,2800,2063,2836,2060,2870,2060,2900,2064,2931,2071,2962,2081,2991,2092,3020,2103,3048,2112,3076,2118,3103,2120,3130,2115,3162,2105,3195,2091,3228,2076,3260,2061,3288,2048,3312,2040,3330]],
  bigair: ['Big Air', 'p', 40, [-1615,2800,-1613,2822,-1610,2853,-1606,2890,-1600,2930,-1595,2958,-1589,2989,-1583,3022,-1576,3055,-1568,3088,-1560,3120,-1551,3152,-1541,3186,-1531,3219,-1521,3250,-1510,3278,-1500,3300,-1466,3334,-1440,3345]],
  },
  // Løypeforming (se mtnGrade): løyper uten dosering, løyper uten utjevning av motbakker, løyper som ikke formes,
  // og hvor bratt svingene kan doseres (skicrossen mer)
  grade: { noBank: ['park', 'bigair', 'nursery'], noFlat: ['park', 'bigair', 'cross'], skip: ['bigair', 'nursery', 'park'], bankMax: { cross: 0.32 } },
  // Løypa mellom trærne: skogen er tynnet ut (35 % av trærne står igjen), ikke preparert
  glades: [['Timber Glades', 70, [930,1300,929,1316,927,1336,925,1358,923,1383,920,1410,917,1440,914,1470,911,1502,909,1535,906,1569,904,1603,902,1638,900,1672,899,1705,899,1738,899,1770,900,1800,902,1830,904,1860,906,1890,908,1921,911,1952,914,1983,918,2014,922,2045,927,2075,932,2106,937,2135,943,2165,949,2193,956,2221,964,2249,971,2275,980,2300,993,2332,1008,2365,1026,2396,1045,2428,1064,2458,1085,2487,1105,2515,1125,2541,1144,2566,1161,2588,1177,2608,1190,2625,1200,2640]]],
  // Kulene i Rollercoaster: fra 150 m ned til 180 m før slutten, én hver 46. meter
  rollers: { forestred: { from: 150, end: 180, step: 46 } },
  // Lys og snøkanoner langs de lange løypene, og fartsmåleren i Stomp Downhill (andel nedover løypa: der farten er størst, ca. 1,5 km ned, på et rett parti)
  lit: ['home', 'cruiser', 'park', 'forestred', 'forestexp', 'downhill'], cannons: ['home', 'downhill', 'forestred'], speedTrap: ['downhill', 0.283],
  // Big air: start på tårnet, hoppet i den bratte kanten og landing ned på plassen ved landsbyen
  bigair: { start: [-1615, 2800], kick: [-1600, 2930] },
  // Hoppbakken: søkes i enden av østryggen ned mot arenaen
  jump: { type: 'k120', x0: 2350, x1: 2650, z0: 2200, z1: 2900 },
  // Bygg: i landsbyen, ved plassen, på midtstasjonen, på parktoppen og ved arenaen
  bldgs: [
    ['apres', 120, 3560], ['rental', 340, 3560], ['hotel', 520, 3640], ['hotel', -320, 3610], ['shop', 420, 3720], ['cafe', 680, 3580], ['bakery', -120, 3690],
    ['grocery', 820, 3700], ['apart', -500, 3730], ['apart', 1010, 3640], ['chalet', 1200, 3720], ['chalet', 1340, 3660], ['chalet', -640, 3610], ['chalet', -780, 3700],
    ['townhouse', 200, 3740], ['hall', 0, 3790], ['inn', 1520, 3620], ['station', -200, 4070], ['apres', -1320, 3480], ['cafe', 2260, 3460],
    ['toprest', 40, 1010], ['cafe', -1120, 700],
  ],
  // Startpunkter: x, z, retning (radianer, 0 = sørover)
  spawn: { mid: [305, 1012, 0], summit: [45, -1345, -1.35], park: [-2080, 606, 0.007], bigair: [-1615, 2806, 0.12], village: [300, 3440, Math.PI] },
};
const mtnPts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push({ x: a[i], z: a[i + 1] }); return o; };
// Bygger hele fjellet i en tom verden (newGame er kjørt). Tar noen sekunder første gang.
function buildMountain() {
  const T = MTN, out = { slopes: {}, lifts: {} };
  for (const [name, type, a, b] of T.lifts) out.lifts[name] = addLift(type, { x: a[0], z: a[1] }, { x: b[0], z: b[1] }, { name, free: true, isFree: false });
  for (const [k, [name, col, w, pts]] of Object.entries(T.pistes)) out.slopes[k] = addSlope(mtnPts(pts), { name, free: true, width: w, lit: T.lit.includes(k), cannons: T.cannons.includes(k) });
  // Skogsløypa: skogen tynnes ut langs linja, mest midt i (35 % igjen), gradvis tettere mot kanten.
  // Originalverdiene huskes, så en ny bygging (samme kart i minnet) ikke tynner ut to ganger.
  if (T.glOrig && T.glOrig.F === FOREST) for (const [k, v] of T.glOrig.m) FOREST[k] = v;
  const keep = new Map();
  for (const [, w, a] of T.glades) {
    const r = w / 2 + 20, n = Math.ceil(r / CELL) + 1;
    for (let q = 0; q < a.length - 2; q += 2) {
      const x0 = a[q], z0 = a[q + 1], x1 = a[q + 2], z1 = a[q + 3], L = Math.hypot(x1 - x0, z1 - z0) || 1;
      for (let t = 0; t <= L; t += CELL * 0.7) {
        const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L, [ci, cj] = cellOf(x, z);
        for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++) {
          const d = dist2d(j * CELL - HALF, i * CELL - HALF, x, z); if (d > r) continue;
          const k = i * N + j, f = lerp(0.35, 1, smooth(w / 2 - 10, r, d)); if (f < (keep.get(k) ?? 1)) keep.set(k, f);
        }
      }
    }
  }
  T.glOrig = { F: FOREST, m: new Map() };
  for (const [k, f] of keep) { T.glOrig.m.set(k, FOREST[k]); FOREST[k] = Math.round(FOREST[k] * f); }
  // Kulene i Rollercoaster: egne snøkuler på tvers av løypa (park.js, type roller), med en knekk på toppen så du letter i fart
  for (const [k, R] of Object.entries(T.rollers || {})) {
    const P = out.slopes[k]; if (!P) continue; P._roll = true;
    for (let s = R.from; s < P.len2 - R.end; s += R.step) { const q = slopeFrame(P, s, 0); addPark('roller', q.x, q.z, q.tx, q.tz, { free: true }); }
  }
  // Fartsmåleren: en port over Stomp Downhill der farten måles når du suser gjennom
  { const [k, f] = T.speedTrap, P = out.slopes[k]; if (P) { const s0 = P.len2 * f, F = slopeFrame(P, s0, 0), w = P.width + 8;
    const g = arch(F.x, F.z, F.nx, F.nz, w, 'SPEED TRAP', '#D12A2F'); P.mesh.add(g); out.trap = { P, s: s0, x: F.x, z: F.z, tx: F.tx, tz: F.tz, w: w / 2 }; } }
  // Stomp Park: elementene der løypa er formet for dem (MTN_PARK i synth.js). Hoppene får farten du faktisk har ved foten
  // av hoppkanten på terrenget slik det ble (høydekartet er grovere enn profilen), regnet fra stående start som løypa er planlagt.
  { const F = mtnParkFrame((a, b) => SYNTH.mountain.raw(a, b)), D = crsMake(MTN_PARK), [ax, az] = MTN_PARK.A;
    const at = (s, x) => [ax + F.d[0] * s + F.m[0] * x, az + F.d[1] * s + F.m[1] * x], V = [];
    let v2 = 0.25;
    for (let s = 0; s <= D.zEnd + 1; s += 0.5) { const [x0, z0] = at(s, 0), [x1, z1] = at(s + 0.5, 0); V.push(Math.sqrt(v2)); v2 = crsStep(v2, (hT(x0, z0) - hT(x1, z1)) / 0.5, 0.5); }
    for (const f of D.feats) { const [x, z] = at(f.z, f.x), o = addPark(f.type, x, z, F.d[0], F.d[1], { free: true, vIn: f.vIn ? V[Math.round(f.z / 0.5)] : undefined }); parkClearsTrees(o); }
    // Halfpipen i målområdet: rett inn i den etter siste hopp
    { const fin = D.secs[D.secs.length - 1], [x, z] = at(fin.z + 18, 0); addPark('pipe', x, z, F.d[0], F.d[1], { free: true }); }
    out.park = { V, plan: D }; }
  // Big air
  { const [sx, sz] = T.bigair.start, [kx, kz] = T.bigair.kick, o = addPark('bigair', kx, kz, kx - sx, kz - sz, { free: true }); parkClearsTrees(o); out.bigair = o; }
  // Hoppbakken: stedet der K120 trenger minst jord, i enden av østryggen ned mot arenaen
  { const J = T.jump; let best = null;
    for (let x = J.x0; x <= J.x1; x += 50) for (let z = J.z0; z <= J.z1; z += 25) for (const a of [-0.3, -0.15, 0, 0.15, 0.3]) {
      const dx = Math.sin(a), dz = Math.cos(a), f = jumpFit(J.type, x, z, dx, dz), e = jumpErrors(J.type, x, z, dx, dz, f).filter(m => !/afford|research/i.test(m));
      if (e.length) continue;
      if (!best || f.earth < best.f.earth) best = { x, z, dx, dz, f };
    }
    if (best) {
      const o = addJump(J.type, best.x, best.z, best.dx, best.dz, { free: true }); out.jump = o;
      // Heisen langs bakken: fra enden av unnarennet opp til toppen av tilløpet
      const Gm = jumpGeom(J.type), px = -best.dz, pz = best.dx, at = (u, v) => ({ x: o.x + o.dx * u + px * v, z: o.z + o.dz * u + pz * v });
      out.lifts['Jump Lift'] = addLift('chair', at(Gm.xO - 15, 24), at(Gm.uTop + 6, 24), { name: 'Jump Lift', free: true, isFree: false });
    }
  }
  // Byggene (ikke oppå parkeringen som newGame har lagt i landsbyen, eller oppå hverandre)
  const clash = (type, x, z) => G.bldgs.some(B => dist2d(B.x, B.z, x, z) < (Math.hypot(...bsize(B.type)) + Math.hypot(...bsize(type))) / 2 + 6);
  for (const [type, x, z] of T.bldgs) if (!clash(type, x, z)) addBldg(type, x, z, { free: true, rot: 0 });
  return out;
}
// Kjør Stomp Mountain fra et startpunkt: et av de faste (mid, summit, park, bigair, village) eller et punkt fra kartet {x, z, psi}
async function startMountain(spot = 'mid') {
  $('modal').hidden = true;
  // Er fjellet allerede bygd, går du bare dit du vil starte
  if (PLAY && PLAY.id === 'mountain' && MTN.built && MTN.built.G === G && REGION.id === MTN.region) { PLAY.menu = false; PLAY.spot = spot; mtnRide(spot); return; }
  if (!PLAY) { if (G) saveLocal(); PLAY = { home: REGION.id }; }
  PLAY.id = 'mountain'; PLAY.menu = false; PLAY.spot = spot;
  if (mode === 'ski') { PLAY.quit = true; exitSki(); PLAY.quit = false; }
  if (REGION.id !== MTN.region) await switchRegion(MTN.region); else if (G) resetWorld();
  // Fjellet tar noen sekunder å bygge: vis det, og la nettleseren tegne skjermen før vi starter
  const ld = $('loading'); ld.textContent = 'Building Stomp Mountain …'; ld.hidden = false;
  await new Promise(r => setTimeout(r, 40));
  try { mtnBuildAndRide(spot); } finally { ld.hidden = true; }
}
function mtnBuildAndRide(spot) {
  newGame();
  G.paused = true; G.t = 120 * 1440 + 12 * 60; startDay(true);
  mtnTod();
  MTN.built = buildMountain(); MTN.built.G = G;
  afterBuild(); updateMaskTex(); treeFocus = { x: 1e9, z: 1e9, r: 0 };
  mtnLifeInit();
  mtnRide(spot);
}
// Tida på døgnet og været, som i de andre løypene
function mtnTod() {
  if (typeof TC !== 'undefined') TC.init = false; if (typeof POST !== 'undefined' && POST) POST.aeFirst = false;
  const tod = presetTod, d0 = 120 * 1440;
  G.t = tod === 'golden' ? d0 + sunsetMinute(1.2) : tod === 'night' ? d0 + Math.max(22 * 60, sunsetMinute(-14)) : d0 + 12 * 60;
  G.today.weather = { type: 'clear', aurora: tod === 'night' ? 1 : 0, temp: tod === 'day' ? -6 : -11, wind: 2, fresh: 0, windDir: 1 };
  // Snøen er den samme hver gang: preparert i alle løypene og 12 cm løssnø utenfor. Uten dette arvet fjellet snøen fra en
  // tilfeldig dag (startDay), og av og til var alle løypene slaps eller is, så hoppene i parken fikk feil fart.
  G.snowSt = { fresh: 12, depth: 90, crust: 0, ice: 0, wind: 0, wet: 0, prevTemp: G.today.weather.temp, prevType: 'clear', day: G.today.day, season: G.season };
  snowNow();
}
// Sett skiløperen på et startpunkt
function mtnRide(spot) {
  if (mode === 'ski') { PLAY.quit = true; exitSki(); PLAY.quit = false; }
  const S = typeof spot === 'string' || !spot ? MTN.spawn[spot] || MTN.spawn.mid : [spot.x, spot.z, spot.psi == null ? null : spot.psi];
  if (mtnAs === 'wing') {
    // Wingsuit: helikopteret slipper deg over stedet du valgte
    if (sk.gear !== 'ski' && sk.gear !== 'board') setGear('ski');
    const nm = typeof spot === 'string' ? (MTN_SPOTS.find(([k]) => k === spot) || [, 'Stomp Mountain'])[1] : 'Stomp Mountain';
    startWingsuit({ name: nm, x: S[0], z: S[1] });
  } else {
    if (sk.gear !== mtnAs && GEAR[mtnAs]) setGear(mtnAs);
    enterSki(S[0], S[1], S[2], 'Stomp Mountain');
  }
  sk.comp = null;
  $('sk-exit').textContent = 'Menu';
  presetWarm();
}

/* ================= Kartet: hovedskjermen i Jump straight in ================= */
// Hele fjellet sett ovenfra. Trykk der du vil starte: nær en løype havner du midt i den, vendt nedover, ellers akkurat der du trykket.
// Hjulet eller to fingre zoomer, dra for å flytte. De faste startpunktene står som nåler på kartet og i lista ved siden av.
// Kartbildet er tegnet fra det ferdig bygde fjellet (skog, berg, bygg, park og hoppbakke). Løyper, heiser og navn tegnes her, så de kan pekes på.
const MTN_MAP = { x0: -2900, z0: -3300, w: 6000, h: 7500, img: 'runs/mountain-map.jpg' };
const MTN_COL = { g: '#1E9A4B', b: '#1E5BD0', r: '#D12A2F', k: '#15181B', p: '#FF7A1A' }, MTN_DIF = { g: 'Green', b: 'Blue', r: 'Red', k: 'Black', p: 'Park' };
// Hva du kjører på: ski, snowboard eller wingsuit (helikopteret slipper deg 150 m over stedet du har valgt)
const MTN_AS = [['ski', 'Ski', 'ski'], ['board', 'Snowboard', 'board'], ['wing', 'Wingsuit', 'wing']], AS_KEY = 'stomp-rideas';
let mtnAs = (() => { try { const v = localStorage.getItem(AS_KEY); return MTN_AS.some(([k]) => k === v) ? v : null; } catch (e) { return null; } })() || (sk.gear === 'board' ? 'board' : 'ski');
function mtnSetAs(a) { mtnAs = a; try { localStorage.setItem(AS_KEY, a); } catch (e) { /* valgfritt */ } if (a !== 'wing' && sk.gear !== a && GEAR[a]) setGear(a); }
// G i bakken bytter utstyr: kartet viser det samme neste gang (ski eller snowboard)
function mtnAsSync() { if (mtnAs !== 'wing' && (sk.gear === 'ski' || sk.gear === 'board')) { mtnAs = sk.gear; try { localStorage.setItem(AS_KEY, mtnAs); } catch (e) { /* valgfritt */ } } }
const MTN_SPOTS = [['mid', 'Mid Station', 'lift'], ['summit', 'Summit', 'peak'], ['park', 'Stomp Park', 'kick'], ['bigair', 'Big Air', 'jumps'], ['village', 'Village', 'home']];
// mtnHelp: hovedmenyen kartet ble åpnet fra var åpnet fra et anlegg du spiller (da står anlegget bak, ikke bildet)
let mtnSel = null, mtnVB = null, mtnLinesC = null, mtnHelp;
try { const v = JSON.parse(localStorage.getItem('stomp-mtn-sel') || 'null'); if (v && isFinite(v.x) && isFinite(v.z)) mtnSel = v; } catch (e) { /* valgfritt */ }
function mtnLines() {
  if (!mtnLinesC) mtnLinesC = Object.entries(MTN.pistes).map(([k, [name, c, w, a]]) => {
    const pts = []; for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1]]);
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { k, name, c, w, pts, len };
  });
  return mtnLinesC;
}
const mtnLiftList = () => MTN.lifts.map(([name, type, a, b]) => ({ name, type, pts: [a, b] }));
const mtnH = (x, z) => { try { return SYNTH.mountain.h(x, z); } catch (e) { return 0; } };
// Nærmeste punkt på en av linjene (løyper eller heiser)
function mtnNearest(x, z, list) {
  let best = null;
  for (const L of list) {
    const p = L.pts;
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i][0], az = p[i][1], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz);
      if (!best || d < best.d) best = { L, d, x: qx, z: qz, psi: Math.atan2(dx, dz) };
    }
  }
  return best;
}
function mtnSpotSel(k) { const sp = MTN_SPOTS.find(q => q[0] === k) || MTN_SPOTS[0], S = MTN.spawn[sp[0]]; return { kind: 'spot', k: sp[0], name: sp[1], x: S[0], z: S[1], psi: S[2] }; }
// Hva du får når du trykker på (x, z): løypa i nærheten, eller akkurat der (men ikke inne i et hus)
function mtnPick(x, z, mpp) {
  const M = MTN_MAP; x = clamp(x, M.x0 + 40, M.x0 + M.w - 40); z = clamp(z, M.z0 + 40, M.z0 + M.h - 40);
  const n = mtnNearest(x, z, mtnLines());
  if (n && n.d < n.L.w / 2 + Math.max(12, 9 * mpp)) return { kind: 'run', k: n.L.k, name: n.L.name, c: n.L.c, x: Math.round(n.x), z: Math.round(n.z), psi: +n.psi.toFixed(3) };
  for (const [t, bx, bz] of MTN.bldgs) {
    const r = Math.hypot(...bsize(t)) / 2 + 5, d = Math.hypot(x - bx, z - bz);
    if (d < r) { const ux = d > 0.5 ? (x - bx) / d : 0, uz = d > 0.5 ? (z - bz) / d : 1; x = bx + ux * r; z = bz + uz * r; }
  }
  return { kind: 'free', name: 'Off piste', x: Math.round(x), z: Math.round(z), psi: null };
}
const mtnSpawnOf = sel => sel.kind === 'spot' ? sel.k : { x: sel.x, z: sel.z, psi: sel.psi };
function mtnSetSel(sel) { mtnSel = sel; try { localStorage.setItem('stomp-mtn-sel', JSON.stringify(sel)); } catch (e) { /* valgfritt */ } }
const mtnKm = L => L >= 1000 ? (L / 1000).toFixed(1).replace('.0', '') + ' km' : Math.round(L / 10) * 10 + ' m';
// Det som står om stedet du har valgt
function mtnInfoHTML(sel) {
  const h = Math.round(mtnH(sel.x, sel.z)), B = [];
  if (sel.kind === 'run') {
    const L = mtnLines().find(l => l.k === sel.k);
    B.push(`<span class="mm-chip"><i class="mm-dot" style="background:${MTN_COL[sel.c]}"></i>${MTN_DIF[sel.c]}</span>`);
    if (L) B.push(`<span class="mm-chip">${pcIcon('route')}${mtnKm(L.len)}</span>`);
  } else if (sel.kind === 'free') {
    const e = 12, g = Math.hypot(mtnH(sel.x + e, sel.z) - mtnH(sel.x - e, sel.z), mtnH(sel.x, sel.z + e) - mtnH(sel.x, sel.z - e)) / (2 * e);
    B.push(`<span class="mm-chip">${pcIcon('drop')}${Math.round(Math.atan(g) * 180 / Math.PI)}°</span>`);
  }
  B.push(`<span class="mm-chip">${pcIcon('peak')}${NF.format(h)} m</span>`);
  const eyebrow = sel.kind === 'run' ? 'Run' : sel.kind === 'free' ? 'Freeride' : 'Start';
  return `<div class="mm-eyebrow">${eyebrow}</div><h2>${esc(sel.name)}</h2><div class="mm-chips">${B.join('')}</div>`;
}
function mtnSVG() {
  const M = MTN_MAP, pl = p => p.map(q => q[0] + ',' + q[1]).join(' ');
  let s = `<rect x="${M.x0}" y="${M.z0}" width="${M.w}" height="${M.h}" fill="#DCE5EE"/><image href="${M.img}" x="${M.x0}" y="${M.z0}" width="${M.w}" height="${M.h}" preserveAspectRatio="none"/>`;
  // Løypene: de brede først, så de smale ligger oppå. Hvit kant under fargen.
  s += '<g class="mm-runs">' + [...mtnLines()].sort((a, b) => b.w - a.w).map(l => {
    const w = Math.round(l.w * 1.15);
    return `<g class="mm-run" data-k="${l.k}"><polyline class="mm-rs" points="${pl(l.pts)}" stroke-width="${w + 80}"/><polyline class="mm-rc" points="${pl(l.pts)}" stroke-width="${w + 26}"/><polyline class="mm-r" points="${pl(l.pts)}" stroke="${MTN_COL[l.c]}" stroke-width="${w}"/></g>`;
  }).join('') + '</g>';
  // Skogsløypa: stiplet (upreparert), mørk med lys kant, som på ekte løypekart
  s += '<g class="mm-glades">' + (MTN.glades || []).map(([name, w, a]) => { const pp = []; for (let i = 0; i < a.length; i += 2) pp.push(a[i] + ',' + a[i + 1]); const P = pp.join(' '); return `<polyline class="mm-gc" points="${P}" stroke-width="${w * 0.5 + 22}"/><polyline class="mm-g" points="${P}" stroke-width="${w * 0.5}"/>`; }).join('') + '</g>';
  // Heisene oppå: mørk strek med lys kant og en stasjon i hver ende
  s += '<g class="mm-lifts">' + mtnLiftList().map(l => {
    const [a, b] = l.pts, ln = `x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"`;
    return `<g class="mm-lift"><line class="mm-lc" ${ln}/><line class="mm-l" ${ln}/><circle cx="${a[0]}" cy="${a[1]}" r="17"/><circle cx="${b[0]}" cy="${b[1]}" r="17"/></g>`;
  }).join('') + '</g>';
  return s;
}
function mtnMap(opt = {}) {
  if (opt.help !== undefined) mtnMap.help = mtnHelp = opt.help;
  const onMtn = !!(PLAY && PLAY.id === 'mountain' && mode === 'ski'), inRun = !!(PLAY && mode === 'ski' && sk.comp && sk.comp.E.preset);
  // Mens kartet er oppe står alt stille. På fjellet kjører du videre i samme fart etterpå.
  if (onMtn) PLAY.menu = true;
  if (inRun) { PLAY.menu = true; sk.vel.set(0, 0, 0); }
  if (!mtnSel) mtnSel = mtnSpotSel('mid');
  const M = MTN_MAP;
  if (!mtnVB) mtnVB = { x: M.x0, y: M.z0, w: M.w, h: M.h };
  const ib = (m, icon, label, extra = '') => `<button class="btn ib" data-m="${m}" aria-label="${label}" title="${label}"${extra}>${pcIcon(icon)}</button>`;
  const back = onMtn || inRun, home = !back && mtnHelp !== true;
  const btns = (back ? `<button class="btn pri" data-m="resume" data-primary>${pcIcon('play')}Resume</button>${ib('again', 'redo', 'Restart')}` : '')
    + ib('settings', 'gear', 'Settings') + (PLAY ? ib('quit', 'home', 'Main menu') : ib('home', 'home', 'Main menu', ' data-primary'));
  const tod = `<div class="seg" role="group" aria-label="Time of day">${Object.entries(TOD).map(([k, v]) => `<button class="seg-b${presetTod === k ? ' on' : ''}" data-m="tod:${k}" aria-pressed="${presetTod === k}" aria-label="${v}" title="${v}">${pcIcon(TOD_ICON[k])}</button>`).join('')}</div>`;
  if (mtnAs !== 'wing') mtnAsSync();
  const skis = mtnAs !== 'ski' ? '' : `<div class="seg" role="group" aria-label="Skis">${pcIcon('ski', 'seg-ic')}${Object.entries(SKI_TYPES).map(([k, v]) => `<button class="seg-b txt${skiType === k ? ' on' : ''}" data-m="skis:${k}" aria-pressed="${skiType === k}" title="${esc(v.name)}">${esc(SKI_SHORT[k] || v.name)}</button>`).join('')}</div>`;
  const shown = PRESETS.filter(Pr => { const r = REGIONS.find(q => q.id === Pr.region) || {}; return WORLD_ON || !r.world; });
  const thumbs = shown.slice(0, 3).map(Pr => `<img src="${runPic(Pr)}" alt="" decoding="async">`).join('');
  // Toppene med navn, men ikke der en startnål allerede står
  const peaks = MTN.peaks.filter(([, x, z]) => x > M.x0 && x < M.x0 + M.w && z > M.z0 && z < M.z0 + M.h && !MTN_SPOTS.some(([k]) => Math.hypot(MTN.spawn[k][0] - x, MTN.spawn[k][1] - z) < 200))
    .map(([n, x, z, h]) => `<div class="mm-peak" data-x="${x}" data-z="${z}"><i></i><span>${esc(n)}</span><small>${NF.format(h)} m</small></div>`).join('');
  const pins = MTN_SPOTS.map(([k, n, ic]) => { const S = MTN.spawn[k]; return `<button type="button" class="mm-pin" data-spot="${k}" data-x="${S[0]}" data-z="${S[1]}" aria-label="${esc(n)}">${pcIcon(ic)}<span>${esc(n)}</span></button>`; }).join('');
  // Løypenavn: flere mulige steder langs linja (data-alt), place() velger det første som ikke overlapper noe annet
  const alts = pts => [0.45, 0.32, 0.58, 0.22, 0.7, 0.14, 0.8].map(f => pts[Math.floor(pts.length * f)]).map(q => q[0] + ',' + q[1]).join(';');
  const labs = mtnLines().filter(l => l.len > 500).map(l => { const q = l.pts[Math.floor(l.pts.length * 0.45)]; return `<div class="mm-lab" data-k="${l.k}" data-x="${q[0]}" data-z="${q[1]}" data-alt="${alts(l.pts)}" data-len="${Math.round(l.len)}"><i class="mm-dot" style="background:${MTN_COL[l.c]}"></i>${esc(l.name)}</div>`; }).join('')
    + (MTN.glades || []).map(([name, w, a]) => { const pp = []; for (let i = 0; i < a.length; i += 2) pp.push([a[i], a[i + 1]]); const q = pp[Math.floor(pp.length * 0.45)]; return `<div class="mm-lab" data-x="${q[0]}" data-z="${q[1]}" data-alt="${alts(pp)}" data-len="1000"><i class="mm-gl"></i>${esc(name)}</div>`; }).join('');
  const you = onMtn ? `<div class="mm-you" data-x="${sk.pos.x.toFixed(0)}" data-z="${sk.pos.z.toFixed(0)}" data-psi="${sk.psi.toFixed(3)}" style="--rot:${(-sk.psi * 180 / Math.PI + 180).toFixed(0)}deg"><i></i></div>` : '';
  const legend = ['g', 'b', 'r', 'k', 'p'].map(c => `<span><i class="mm-dot" style="background:${MTN_COL[c]}"></i>${MTN_DIF[c]}</span>`).join('') + '<span><i class="mm-gl"></i>Glades</span><span><i class="mm-ll"></i>Lift</span>';
  const ord = { g: 0, b: 1, r: 2, k: 3, p: 4 }, runs = [...mtnLines()].sort((a, b) => ord[a.c] - ord[b.c] || a.name.localeCompare(b.name));
  const rows = runs.map(l => `<button type="button" class="mm-row" data-run="${l.k}"><i class="mm-dot" style="background:${MTN_COL[l.c]}"></i><span>${esc(l.name)}</span><small>${mtnKm(l.len)}</small></button>`).join('');
  const spots = MTN_SPOTS.map(([k, n, ic]) => `<button type="button" class="mm-spot" data-spot="${k}">${pcIcon(ic)}<span>${esc(n)}</span></button>`).join('');
  const html = `<div class="card runs mtnmap" role="dialog" aria-modal="true" aria-label="Stomp Mountain">
    <div class="runs-head mm-head"><h1>Stomp Mountain</h1><div class="mm-ctl">${tod}${skis}</div><div class="runs-btns">${btns}</div></div>
    <div class="mm-main">
      <div class="mm-map" aria-label="Map of Stomp Mountain">
        <svg class="mm-svg" viewBox="${mtnVB.x} ${mtnVB.y} ${mtnVB.w} ${mtnVB.h}" preserveAspectRatio="xMidYMid meet">${mtnSVG()}</svg>
        <div class="mm-ov">${labs}${peaks}${pins}${you}<div class="mm-pick" data-x="0" data-z="0"><i></i></div></div>
        <div class="mm-tip" hidden></div>
        <div class="mm-legend">${legend}</div>
        <div class="mm-zoom"><button type="button" data-zoom="in" aria-label="Zoom in" title="Zoom in">${pcIcon('plus')}</button><button type="button" data-zoom="out" aria-label="Zoom out" title="Zoom out">${pcIcon('minus')}</button><button type="button" data-zoom="fit" aria-label="Whole mountain" title="Whole mountain">${pcIcon('fit')}</button><button type="button" class="mm-3db" data-zoom="3d" aria-label="3D map" title="3D map">3D</button></div>
      </div>
      <aside class="mm-side">
        <div class="mm-info"></div>
        <div class="mm-as" role="group" aria-label="Ride as">${MTN_AS.map(([k, n, ic]) => `<button type="button" class="mm-asb${mtnAs === k ? ' on' : ''}" data-m="as:${k}" aria-pressed="${mtnAs === k}">${pcIcon(ic)}<span>${n}</span></button>`).join('')}</div>
        <button type="button" class="btn pri mm-ride" data-m="mtnride">${mtnAs === 'wing' ? pcIcon('heli', 'ln') + 'Fly' : pcIcon('play') + 'Ride'}</button>
        <div class="mm-spots">${spots}</div>
        <div class="mm-list"><div class="mm-lh">Runs<small>${runs.length}</small></div><div class="mm-lr">${rows}</div></div>
        <button type="button" class="mm-more" data-m="runs"><span class="mm-th">${thumbs}</span><span class="mm-mt"><b>More runs</b><small>${shown.length}</small></span>${pcIcon('arrow')}</button>
      </aside>
    </div></div>`;
  showModal(html, m => {
    if (m === 'home') { showIntro(mtnMap.help !== false); return; }
    if (m.startsWith('tod:')) { setTod(m.slice(4)); if (onMtn) mtnTod(); mtnMap(); return; }
    if (m.startsWith('skis:')) { setSkiType(m.slice(5)); if (back) flash(SKI_TYPES[skiType].name, '', 1.2); mtnMap(); return; }
    if (m.startsWith('as:')) { mtnSetAs(m.slice(3)); mtnMap(); return; }
    if (m === 'mtnride') { startMountain(mtnSpawnOf(mtnSel)); return; }
    if (m === 'runs') { presetNextHome = home; presetMenu(); return; }
    if (m === 'settings') { if (PLAY) PLAY.menu = false; showSettings(); return; }
    if (m === 'again' && PLAY) { PLAY.menu = false; if (onMtn) mtnRide(PLAY.spot); else resetComp(); return; }
    presetAction(m);
  });
  menuBg(home);
  mtnMapWire($('modal').querySelector('.mtnmap'));
}
// Visningen for det flate kartet: SVG-en med viewBox (mtnVB). 3D-kartet har den samme formen (m3View i mtnmap3d.js).
function mtnFlatView(map, svg) {
  const M = MTN_MAP;
  const toW = (cx, cy) => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const q = p.matrixTransform(m.inverse()); return { x: q.x, z: q.y }; };
  const mpp = () => mtnVB.w / Math.max(1, svg.getBoundingClientRect().width);
  const clampVB = () => { mtnVB.x = clamp(mtnVB.x, M.x0, M.x0 + M.w - mtnVB.w); mtnVB.y = clamp(mtnVB.y, M.z0, M.z0 + M.h - mtnVB.h); };
  return {
    is3d: false,
    scale: () => mtnVB.w,
    zoomed: () => mtnVB.w < M.w * 0.42,
    mpp,
    toWorld(cx, cy) { const q = toW(cx, cy); return q && { ...q, mpp: mpp() }; },
    begin: () => ({ ...mtnVB }),
    pan(s, dx, dy) { const k = mpp(); mtnVB.x = s.x - dx * k; mtnVB.y = s.y - dy * k; clampVB(); },
    orbit() { /* bare i 3D */ },
    // Zoom rundt et punkt på skjermen
    zoomAt(f, cx, cy) {
      if (cx == null) { const r = svg.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      const w0 = mtnVB.w, w = clamp(w0 / f, M.w / 7, M.w), h = w * M.h / M.w, a = toW(cx, cy); if (!a) return;
      mtnVB.x = a.x - (a.x - mtnVB.x) * w / w0; mtnVB.y = a.z - (a.z - mtnVB.y) * w / w0; mtnVB.w = w; mtnVB.h = h; clampVB();
    },
    fit() { mtnVB = { x: M.x0, y: M.z0, w: M.w, h: M.h }; },
    select() { /* løypa merkes med klassen sel i SVG-en */ },
    frame(r) {
      svg.setAttribute('viewBox', `${mtnVB.x} ${mtnVB.y} ${mtnVB.w} ${mtnVB.h}`);
      const m = svg.getScreenCTM(); if (!m) return null;
      /** @type {(x: number, z: number) => [number, number, boolean]} */
      const P = (x, z) => [m.a * x + m.c * z + m.e - r.left, m.b * x + m.d * z + m.f - r.top, false];
      return P;
    },
  };
}
// Alt som skjer på kartet: velge, peke, zoome, dra (og snu i 3D med høyre museknapp eller Shift)
function mtnMapWire(root) {
  const map = root.querySelector('.mm-map'), svg = root.querySelector('.mm-svg'), tip = root.querySelector('.mm-tip'), info = root.querySelector('.mm-info');
  const img = svg.querySelector('image'); img.addEventListener('error', () => img.remove(), { once: true });
  const view = (m3Want() && m3View(map)) || mtnFlatView(map, svg);
  map.classList.toggle('is3d', view.is3d);
  const t3 = root.querySelector('[data-zoom="3d"]'); if (t3) { t3.setAttribute('aria-pressed', String(view.is3d)); t3.hidden = M3.fail || gfxLevel === 'low'; }
  const toWorld = (cx, cy) => view.toWorld(cx, cy);
  function place() {
    const r = map.getBoundingClientRect(), P = view.frame(r); if (!P) return;
    root.classList.toggle('zoomed', view.zoomed());
    for (const el of root.querySelectorAll('.mm-ov [data-x]')) {
      const x = +el.dataset.x, z = +el.dataset.z, [px, py, back] = P(x, z);
      el.style.left = px.toFixed(1) + 'px'; el.style.top = py.toFixed(1) + 'px';
      el.classList.toggle('off', back || px < -30 || py < -30 || px > r.width + 30 || py > r.height + 30);
      // Pilen for der du står peker dit du kjører, også når 3D-kameraet er snudd
      if (view.is3d && el.dataset.psi) { const s = +el.dataset.psi, [qx, qy] = P(x + Math.sin(s) * 60, z + Math.cos(s) * 60); el.style.setProperty('--rot', (Math.atan2(qx - px, py - qy) * 180 / Math.PI).toFixed(0) + 'deg'); }
    }
    if (root.classList.contains('zoomed')) placeLabels(P, r);
  }
  // Løypenavnene uten overlapp: topper, nåler og «du er her» først, så navnene etter lengde, hvert på første ledige sted langs løypa
  function placeLabels(P, r) {
    const boxes = [], hit = b => boxes.some(o => b.l < o.r + 4 && b.r > o.l - 4 && b.t < o.b + 3 && b.b > o.t - 3);
    for (const el of root.querySelectorAll('.mm-ov [data-x]:not(.mm-lab):not(.off)')) { if (el.offsetParent === null) continue; const q = el.getBoundingClientRect(); if (q.width) boxes.push({ l: q.left - r.left, t: q.top - r.top, r: q.right - r.left, b: q.bottom - r.top }); }
    const labs = [...root.querySelectorAll('.mm-ov .mm-lab')].sort((a, b) => b.dataset.len - a.dataset.len);
    for (const el of labs) {
      if (!el._wh) el._wh = [el.offsetWidth, el.offsetHeight]; const [w, h] = el._wh; let ok = false;
      for (const c of el.dataset.alt.split(';')) {
        const [x, z] = c.split(',').map(Number), [px, py, back] = P(x, z);
        const bx = { l: px + 10, t: py - h / 2, r: px + 10 + w, b: py + h / 2 };
        if (back || bx.l < 4 || bx.t < 4 || bx.r > r.width - 4 || bx.b > r.height - 4 || hit(bx)) continue;
        el.style.left = px.toFixed(1) + 'px'; el.style.top = py.toFixed(1) + 'px'; boxes.push(bx); ok = true; break;
      }
      el.classList.toggle('off', !ok);
    }
  }
  function show(sel) {
    info.innerHTML = mtnInfoHTML(sel);
    const pk = root.querySelector('.mm-pick'); pk.dataset.x = sel.x; pk.dataset.z = sel.z; pk.classList.toggle('spot', sel.kind === 'spot');
    for (const g of root.querySelectorAll('.mm-run')) g.classList.toggle('sel', sel.kind === 'run' && g.dataset.k === sel.k);
    for (const b of root.querySelectorAll('[data-spot]')) b.classList.toggle('on', sel.kind === 'spot' && b.dataset.spot === sel.k);
    for (const b of root.querySelectorAll('[data-run]')) b.classList.toggle('on', sel.kind === 'run' && b.dataset.run === sel.k);
    view.select(sel.kind === 'run' ? sel : null);
    place();
  }
  function choose(sel) { mtnSetSel(sel); show(sel); }
  map.addEventListener('wheel', e => { e.preventDefault(); view.zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY); place(); }, { passive: false });
  map.addEventListener('contextmenu', e => { if (view.is3d) e.preventDefault(); });
  const ptrs = new Map(); let drag = null;
  map.addEventListener('pointerdown', e => {
    if (e.target.closest('.mm-pin, .mm-zoom, .mm-legend')) return;
    try { map.setPointerCapture(e.pointerId); } catch (er) { /* ikke alle */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [p1, p2] = [...ptrs.values()]; drag = { pinch: true, d0: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, s0: view.scale(), moved: true }; }
    else drag = { sx: e.clientX, sy: e.clientY, s: view.begin(), orbit: view.is3d && (e.button === 2 || e.shiftKey), moved: false };
    tip.hidden = true;
  });
  map.addEventListener('pointermove', e => {
    if (ptrs.has(e.pointerId)) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (drag && drag.pinch && ptrs.size === 2) {
        const [p1, p2] = [...ptrs.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, f = d / drag.d0 * drag.s0 / view.scale();
        view.zoomAt(f, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2); place(); return;
      }
      if (drag && !drag.pinch) {
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; map.classList.add('drag'); }
        if (drag.moved) { if (drag.orbit) view.orbit(drag.s, dx, dy); else view.pan(drag.s, dx, dy); place(); }
      }
      return;
    }
    // Pek: navnet på løypa eller heisen du peker på
    const q = toWorld(e.clientX, e.clientY);
    for (const g of root.querySelectorAll('.mm-run.hi, .mm-lab.hov')) g.classList.remove('hi', 'hov');
    if (!q) { tip.hidden = true; return; }
    const k = q.mpp, n = mtnNearest(q.x, q.z, mtnLines());
    if (n && n.d < n.L.w / 2 + Math.max(12, 9 * k)) {
      // Navnet står allerede i skiltet ved musa, så løypas eget navn på kartet skjules så lenge
      const g = root.querySelector(`.mm-run[data-k="${n.L.k}"]`); if (g) g.classList.add('hi');
      const lb = root.querySelector(`.mm-lab[data-k="${n.L.k}"]`); if (lb) lb.classList.add('hov');
      tip.innerHTML = `<i class="mm-dot" style="background:${MTN_COL[n.L.c]}"></i>${esc(n.L.name)}`;
    } else {
      const l = mtnNearest(q.x, q.z, mtnLiftList());
      if (l && l.d < 8 * k) tip.innerHTML = `${pcIcon('lift')}${esc(l.L.name)}`; else { tip.hidden = true; return; }
    }
    const r = map.getBoundingClientRect(); tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.hidden = false;
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (drag && !drag.moved && !drag.pinch && !drag.orbit && e.type === 'pointerup') { const q = toWorld(e.clientX, e.clientY); if (q) choose(mtnPick(q.x, q.z, q.mpp)); }
    if (!ptrs.size) { drag = null; map.classList.remove('drag'); }
  };
  map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
  map.addEventListener('pointerleave', () => { if (!ptrs.size) { tip.hidden = true; for (const g of root.querySelectorAll('.mm-run.hi, .mm-lab.hov')) g.classList.remove('hi', 'hov'); } });
  // Dobbeltklikk: kjør med en gang
  map.addEventListener('dblclick', e => { if (e.target.closest('.mm-zoom, .mm-legend')) return; $('modal').hidden = true; startMountain(mtnSpawnOf(mtnSel)); });
  for (const b of root.querySelectorAll('[data-spot]')) {
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => { e.stopPropagation(); choose(mtnSpotSel(b.dataset.spot)); });
  }
  // Løypelista: start øverst i løypa, vendt nedover. Peker du på en, lyser den opp på kartet.
  for (const b of root.querySelectorAll('[data-run]')) {
    const L = mtnLines().find(l => l.k === b.dataset.run), g = root.querySelector(`.mm-run[data-k="${b.dataset.run}"]`);
    b.addEventListener('click', () => {
      const [a, c] = L.pts, d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = Math.min(12, d / 2) / d;
      choose({ kind: 'run', k: L.k, name: L.name, c: L.c, x: Math.round(a[0] + (c[0] - a[0]) * t), z: Math.round(a[1] + (c[1] - a[1]) * t), psi: +Math.atan2(c[0] - a[0], c[1] - a[1]).toFixed(3) });
    });
    b.addEventListener('pointerenter', () => g && g.classList.add('hi'));
    b.addEventListener('pointerleave', () => g && g.classList.remove('hi'));
  }
  for (const b of root.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => {
    const z = b.dataset.zoom;
    if (z === '3d') { m3Set(!view.is3d); mtnMap(); return; }
    if (z === 'fit') view.fit(); else view.zoomAt(z === 'in' ? 1.6 : 1 / 1.6);
    place();
  });
  // Plasseringen følger med når vinduet endrer størrelse
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { if (!root.isConnected) { ro.disconnect(); return; } place(); }); ro.observe(map); }
  show(mtnSel);
}

/* ================= Liv på fjellet: folk i løypene og dyr som dukker opp ================= */
// Skiløpere kjører alle løypene (flest i de lange). De svinger unna når du kommer fort, og kolliderer dere, går dere
// begge over ende. Av og til står en elg midt i løypa et stykke foran deg, en reinflokk krysser, eller en rev pilet over.
// Suser du tett forbi uten å treffe, får du en kommentar. Bare løypene nær deg regnes ut, og de nærmeste tegnes.
const ML = { sk: [], slots: [], gag: [], gagT: 18 };
const ML_HIDE = { x: 0, y: -9999, z: 0, hd: 0, lean: 0, crouch: 0 };
const ML_GAG = [
  ['elg', 0.42, ['The moose didn’t even blink', 'Moose: totally unimpressed', 'That moose owns this piste']],
  ['rein', 0.36, ['The reindeer had right of way', 'Reindeer traffic jam', 'You just split a herd of reindeer']],
  ['rev', 0.22, ['The fox was faster', 'Outrun by a fox']],
];
// Hvor langt ned i løypa et punkt er (hele løypa søkes, så det stemmer uansett hvor du er)
function mtnS(P, x, z) { const S = P.samples; let b = 1e18, k = 0; for (let i = 0; i < S.length; i++) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < b) { b = d; k = i; } } return S[k].d; }
const mtnNoPeople = P => P === MTN.built.slopes.park || P === MTN.built.slopes.bigair;
function mtnLifeInit() {
  const r = mulberry32(911);
  ML.sk = []; ML.slots = new Array(SLOPER_MAX).fill(null); ML.gag = []; ML.gagT = 14 + r() * 8;
  animals = animals.filter(a => !a.gag);
  lottaInit();
  for (const P of Object.values(MTN.built.slopes)) {
    if (mtnNoPeople(P) || !P.samples || P.len2 < 100) continue;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of P.samples) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    P._bb = [x0, x1, z0, z1];
    const n = clamp(Math.round(P.len2 / 160), 2, 22);
    for (let i = 0; i < n; i++) ML.sk.push({ P, s: r() * P.len2, v: 5 + P.diff * 1.6 + r() * 5.5, lam: 24 + r() * 26, amp: P.width * (0.1 + r() * 0.24), c: (r() - 0.5) * P.width * 0.5, ph: r() * TAU, lean: 0, av: 0, fall: 0, hold: 0, x: 1e9, y: -9999, z: 1e9, hd: 0, slot: -1 });
  }
}
function mtnLifeStep(dt) {
  if (PLAY.menu) dt = 0;
  const cp = camera.position, p = sk.pos, sp = sk.vel.length(), near = [];
  const canHit = sk.crash <= 0 && !sk.ride && sk.ground && mode === 'ski' && !PLAY.menu;
  for (const a of ML.sk) {
    const P = a.P, bb = P._bb;
    if (a.hold > 0) { a.hold -= dt; if (a.hold <= 0) a.fall = 0; }
    else { a.s += a.v * dt; if (a.s > P.len2 - 8) a.s = Math.random() * 30; }
    // Løyper langt unna regnes ikke ut
    if (cp.x < bb[0] - 320 || cp.x > bb[1] + 320 || cp.z < bb[2] - 320 || cp.z > bb[3] + 320) { a.x = 1e9; continue; }
    const w = a.s / a.lam * TAU + a.ph, d0 = Math.hypot(a.x - p.x, a.z - p.z);
    // Unna for deg: over til den andre siden av løypa når du kommer nær i fart
    if (d0 < 18 && sp > 4 && !a.fall) { const F0 = slopeFrame(P, a.s, 0), side = (a.x - p.x) * F0.nx + (a.z - p.z) * F0.nz >= 0 ? 1 : -1; a.av = lerp(a.av, side * P.width * 0.3, 1 - Math.exp(-3 * dt)); }
    else a.av = lerp(a.av, 0, 1 - Math.exp(-dt));
    const lat = clamp(a.c + Math.sin(w) * a.amp + a.av, -P.width * 0.45, P.width * 0.45), F = slopeFrame(P, a.s, lat);
    a.x = F.x; a.z = F.z; a.y = pisteY(F.x, F.z) - 0.02 + (P._roll ? parkH(F.x, F.z) : 0);
    const dl = Math.cos(w) * a.amp * TAU / a.lam; a.hd = Math.atan2(F.tx + F.nx * dl, F.tz + F.nz * dl);
    a.lean = a.fall ? 0 : lerp(a.lean, clamp(-Math.sin(w) * a.amp * (TAU / a.lam) ** 2 * a.v * a.v / 9.81 * 0.5, -0.8, 0.8), 1 - Math.exp(-6 * dt));
    const dx = a.x - p.x, dz = a.z - p.z, dd = Math.hypot(dx, dz);
    // Står du stille eller kjører rolig, kjører de rundt deg. I fart kan du treffe dem.
    if (dd < 3.5 && dd > 0.01 && sp < 5 && !a.fall) { a.x = p.x + dx / dd * 3.5; a.z = p.z + dz / dd * 3.5; }
    else if (canHit && dd < 1.3 && sp >= 5 && !a.fall) { a.fall = dx >= 0 ? 1 : -1; a.hold = 5; crash('Crashed into another skier!', 'Give others room on the piste'); }
    else if (canHit && dd < 3.2 && sp >= 9 && !a.fall) flowNear(a, 'skier', 100);
    const dc = (a.x - cp.x) ** 2 + (a.z - cp.z) ** 2;
    if (dc < 270 * 270) near.push([dc, a]);
  }
  // De nærmeste får en plass hver og beholder den, så fargene ikke bytter mellom folk
  near.sort((u, v) => u[0] - v[0]);
  const vis = new Set(); for (let i = 0; i < Math.min(near.length, SLOPER_MAX); i++) vis.add(near[i][1]);
  for (let i = 0; i < ML.slots.length; i++) { const a = ML.slots[i]; if (a && !vis.has(a)) { a.slot = -1; ML.slots[i] = null; } }
  for (const a of vis) if (a.slot < 0) { const i = ML.slots.indexOf(null); if (i >= 0) { ML.slots[i] = a; a.slot = i; } }
  let last = -1; for (let i = 0; i < ML.slots.length; i++) if (ML.slots[i]) last = i;
  const list = [];
  for (let i = 0; i <= last; i++) {
    const a = ML.slots[i];
    // Den som er helt inntil kameraet, tegnes ikke (ellers fyller en jakke hele bildet)
    const inCam = a && (a.x - cp.x) ** 2 + (a.y - cp.y) ** 2 + (a.z - cp.z) ** 2 < 3.2 * 3.2;
    list.push(a && !inCam ? { x: a.x, y: a.y - (a.fall ? 0.5 : 0), z: a.z, hd: a.hd, lean: a.lean, crouch: a.fall ? 0.9 : a.v > 11 ? 0.4 : 0.1, roll: a.fall ? a.fall * 1.35 : 0 } : ML_HIDE);
  }
  mtnGag(dt); mtnTrap(); lottaStep(dt);
  return list;
}
// Dyr som dukker opp i løypa foran deg
function mtnGag(dt) {
  if (PLAY.menu || mode !== 'ski' || typeof animals === 'undefined') return;
  const p = sk.pos, sp = sk.vel.length();
  // Langt bak deg: de forsvinner
  ML.gag = ML.gag.filter(g => {
    if (g.an.some(a => dist2d(a.x, a.z, p.x, p.z) < 700)) return true;
    animals = animals.filter(a => !g.an.includes(a)); return false;
  });
  // Tett forbi uten å treffe: en kommentar
  for (const g of ML.gag) if (!g.said) for (const a of g.an) if (dist2d(a.x, a.z, p.x, p.z) < 4.5 && sp > 8 && sk.crash <= 0) { g.said = true; flash('Close call!', g.lines[Math.floor(Math.random() * g.lines.length)], 2.2); break; }
  ML.gagT -= dt;
  if (ML.gagT > 0 || ML.gag.length >= 2 || sk.ride || !sk.ground || sp < 6 || sk.crash > 0) return;
  const P = sk.piste; if (!P || !P.samples || !P.len2 || mtnNoPeople(P)) { ML.gagT = 3; return; }
  const me = mtnS(P, p.x, p.z), s = me + clamp(sp * 5.5, 90, 170);
  if (s > P.len2 - 30) { ML.gagT = 4; return; }
  let u = Math.random(), pick = ML_GAG[0]; for (const g of ML_GAG) { if (u < g[1]) { pick = g; break; } u -= g[1]; }
  const [k, , lines] = pick, A = ANIMAL_TYPES[k], n = k === 'rein' ? 3 + Math.floor(Math.random() * 4) : 1;
  if (animals.filter(a => a.k === k).length + n > A.max) { ML.gagT = 5; return; }
  const side = Math.random() < 0.5 ? -1 : 1, an = [];
  for (let i = 0; i < n; i++) {
    // Elgen står midt i løypa, reinen krysser i flokk, reven kommer fra kanten
    const lat0 = k === 'rev' ? side * P.width * 0.45 : side * P.width * (k === 'elg' ? Math.random() * 0.25 : 0.15 + Math.random() * 0.3);
    const F0 = slopeFrame(P, s + (Math.random() - 0.5) * (k === 'rein' ? 16 : 4), lat0), F1 = slopeFrame(P, s + (Math.random() - 0.5) * 12, -side * (P.width / 2 + 30));
    const a = { k, A, x: F0.x, z: F0.z, hx: F1.x, hz: F1.z, tx: F1.x, tz: F1.z, y: hAt(F0.x, F0.z), hd: Math.atan2(F1.x - F0.x, F1.z - F0.z), st: 'walk', tm: 60, sp: 0, ph: Math.random() * 10, head: 0, alt: 0, vy: 0, flee: k === 'elg' ? 10 : k === 'rein' ? 16 : 12, gag: true };
    animals.push(a); an.push(a);
  }
  ML.gag.push({ an, lines }); ML.gagT = 26 + Math.random() * 20;
}

/* ================= Løypeforming ================= */
// Som i et ekte anlegg graves løypene ut i terrenget (her i høydekartet, før skog, heiser og hus legges på):
// lengdeprofilen glattes (to runder med glidende snitt over ±42 m, så humper og kanter forsvinner), tverrhellingen flates
// ut (85 %, høyst 10 m graving eller fylling), og svingene doseres som i en bob-bane: dosering = v²·κ/g for 18 m/s, høyst
// 0,22 (12°). Utenfor løypa går terrenget gradvis over til det urørte på 28 m. Kulene i Rollercoaster er egne snøkuler oppå (se MTN.rollers):
// høydekartet har ruter på 14 m og kan ikke lage en knekk som får deg til å lette.
const GRADE = { fall: 28, maxCut: 10, cross: 0.85, v: 18, bank: 0.22, win: 7, step: 6 };
function mtnGrade() {
  if (typeof HM === 'undefined' || !HM) return;
  // Alle løypene regner profilen sin ut fra det urørte terrenget (HM endres først til slutt), så rekkefølgen ikke spiller noen rolle.
  // Per rute blandes målhøydene: løypa du står inni veier mest (vekt⁴), i kryss og innløp deles det jevnt.
  const C = MTN.grade || {}, bestD = new Float32Array(N * N).fill(1e9), tgt = new Float32Array(N * N), wgt = new Float32Array(N * N), touched = [];
  const acc = new Float32Array(N * N), accW = new Float32Array(N * N), maxW = new Float32Array(N * N), all = [];
  for (const L of mtnLines()) {
    if ((C.skip || []).includes(L.k)) continue;
    // Senterlinja hver 6. meter
    const S = []; let d = 0;
    for (let q = 0; q < L.pts.length - 1; q++) {
      const [x0, z0] = L.pts[q], [x1, z1] = L.pts[q + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1e-6;
      for (let t = q ? GRADE.step - ((d % GRADE.step) || GRADE.step) : 0; t < l; t += GRADE.step) S.push({ x: x0 + (x1 - x0) * t / l, z: z0 + (z1 - z0) * t / l, d: d + t });
      d += l;
    }
    const [xe, ze] = L.pts[L.pts.length - 1]; S.push({ x: xe, z: ze, d });
    const n = S.length; if (n < 6) continue;
    let h = S.map(q => hAt(q.x, q.z));
    // Vinduet krymper symmetrisk mot endene, så start og slutt (ved stasjonene og der løypa går inn i en annen) står på samme høyde som før
    for (let pass = 0; pass < 2; pass++) { const o = h.slice(); for (let k = 0; k < n; k++) { const w = Math.min(GRADE.win, k, n - 1 - k); let t = 0; for (let j = k - w; j <= k + w; j++) t += o[j]; h[k] = t / (2 * w + 1); } }
    // Ingen motbakker: kanter skjæres ned og søkk fylles opp like mye (snittet av løpende minimum forfra og løpende maksimum bakfra,
    // begge går bare nedover). Endene står som før. Ikke i parken, big air og skicrossen, der formen er bygd med vilje.
    if (!(C.noFlat || []).includes(L.k)) {
      const lo = h.slice(), hi = h.slice();
      for (let k = 1; k < n; k++) lo[k] = Math.min(lo[k - 1], h[k]);
      for (let k = n - 2; k >= 0; k--) hi[k] = Math.max(hi[k + 1], h[k]);
      for (let k = 0; k < n; k++) h[k] = lerp(h[k], (lo[k] + hi[k]) / 2, smooth(0, 40, S[k].d) * smooth(0, 40, d - S[k].d));
    }
    // Retningen over ±30 m og krumningen over ±36 m, så knekkene i linja ikke gir hopp i doseringen
    const ang = S.map((q, k) => { const a = S[Math.max(0, k - 5)], b = S[Math.min(n - 1, k + 5)]; return Math.atan2(b.x - a.x, b.z - a.z); });
    const bankMax = (C.bankMax || {})[L.k] ?? GRADE.bank, noBank = (C.noBank || []).includes(L.k);
    let bank = ang.map((a, k) => {
      if (noBank) return 0;
      const k0 = Math.max(0, k - 6), k1 = Math.min(n - 1, k + 6); let da = ang[k1] - ang[k0]; da = Math.atan2(Math.sin(da), Math.cos(da));
      const kap = da / Math.max(1, S[k1].d - S[k0].d); return clamp(GRADE.v * GRADE.v * kap / 9.81, -bankMax, bankMax);
    });
    // Doseringen bygges gradvis opp og ned: glidende snitt over ±48 m, to runder. Ellers blir det humper midt i løypa,
    // fordi rutene i høydekartet (14 m) ligger litt til siden for senterlinja.
    for (let pass = 0; pass < 2 && !noBank; pass++) { const o = bank.slice(); for (let k = 0; k < n; k++) { let t = 0, c = 0; for (let j = Math.max(0, k - 8); j <= Math.min(n - 1, k + 8); j++) { t += o[j]; c++; } bank[k] = t / c; } }
    // Ingen dosering de første og siste 30 m (stasjonene jevnes flate etterpå)
    for (let k = 0; k < n; k++) bank[k] *= smooth(0, 30, S[k].d) * smooth(0, 30, d - S[k].d);
    const half = L.w / 2, R = half + GRADE.fall, nc = Math.ceil(R / CELL) + 1;
    for (let k = 0; k < n; k++) {
      const q = S[k], tx = Math.sin(ang[k]), tz = Math.cos(ang[k]), nx = tz, nz = -tx;
      // Helningen langs løypa her, så ruter litt foran eller bak punktet får sin egen høyde (ellers blir det trapper)
      const ka = Math.max(0, k - 1), kb = Math.min(n - 1, k + 1), dh = (h[kb] - h[ka]) / Math.max(1, S[kb].d - S[ka].d);
      const ci = Math.round((q.z + HALF) / CELL), cj = Math.round((q.x + HALF) / CELL);
      for (let i = ci - nc; i <= ci + nc; i++) for (let j = cj - nc; j <= cj + nc; j++) {
        if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue;
        const dx = j * CELL - HALF - q.x, dz = i * CELL - HALF - q.z, dd = Math.hypot(dx, dz), c = i * N + j; if (dd > R || dd >= bestD[c]) continue;
        if (bestD[c] === 1e9) touched.push(c);
        // Forbi start og slutt (ved stasjonene) går formingen over til urørt terreng på 28 m, akkurat som ut til sidene
        const lat = dx * nx + dz * nz, al = dx * tx + dz * tz, past = k === 0 ? Math.max(0, -al) : k === n - 1 ? Math.max(0, al) : 0;
        bestD[c] = dd; tgt[c] = h[k] + al * dh - lat * bank[k]; wgt[c] = (1 - smooth(half, R, Math.abs(lat))) * (1 - smooth(0, GRADE.fall, past));
      }
    }
    for (const c of touched) {
      const w = wgt[c], b = w * w * w * w + 1e-6; if (!accW[c]) all.push(c);
      acc[c] += tgt[c] * b; accW[c] += b; if (w > maxW[c]) maxW[c] = w; bestD[c] = 1e9;
    }
    touched.length = 0;
  }
  for (const c of all) HM[c] += clamp(acc[c] / accW[c] - HM[c], -GRADE.maxCut, GRADE.maxCut) * maxW[c] * GRADE.cross;
}
// Fartsmåleren: når du krysser porten nedover, måles farten. Rekorden huskes.
const TRAP_KEY = 'stomp-speedtrap';
function mtnTrap() {
  const T = MTN.built && MTN.built.trap; if (!T || mode !== 'ski' || sk.ride || sk.wing || RP.on || PLAY.menu) { if (T) T.prev = null; return; }
  const p = sk.pos, a = (p.x - T.x) * T.tx + (p.z - T.z) * T.tz, lat = Math.abs((p.x - T.x) * T.tz - (p.z - T.z) * T.tx);
  if (T.prev != null && T.prev < 0 && a >= 0 && lat < T.w + 4 && sk.crash <= 0) {
    const kmh = Math.round(sk.vel.length() * 3.6); let best = 0; try { best = +localStorage.getItem(TRAP_KEY) || 0; } catch (e) { /* valgfritt */ }
    if (kmh > best) { try { localStorage.setItem(TRAP_KEY, String(kmh)); } catch (e) { /* valgfritt */ } }
    flash(kmh + ' km/h', kmh > best ? (best ? 'New record! Old: ' + best + ' km/h' : 'Speed trap') : 'Record ' + best + ' km/h', 2.6);
  }
  T.prev = a;
}
