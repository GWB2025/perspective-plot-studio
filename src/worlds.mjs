// Original architectural plans authored for Perspective Plot Studio.
// All dimensions are metres. # = solid; A–Z = named height zones.
export const WORLDS=[
  {
    name:"North Gallery",cellSize:2.4,
    zones:{A:{floor:0,ceiling:2.8},B:{floor:.15,ceiling:4.4},C:{floor:.15,ceiling:2.65},D:{floor:.3,ceiling:3.5}},
    rows:[
      "#############",
      "#AAAA#BBBBBB#",
      "#AAAA#BBBBBB#",
      "#AAAABBBBBBB#",
      "###A####B####",
      "#CCCCCCCBCCC#",
      "#CCC#CCCBCCC#",
      "#CCC#CCCBCCC#",
      "#DDDDDDDBDDD#",
      "#DDDDDDDDDDD#",
      "#############"
    ],
    start:{x:8.4,z:8.4,yaw:90}
  },
  {
    name:"Lightwell",cellSize:2.2,
    zones:{A:{floor:0,ceiling:3.3},B:{floor:.18,ceiling:2.65},C:{floor:.36,ceiling:4.1}},
    rows:[
      "###########",
      "#AAAAABBBB#",
      "#AAAAABBBB#",
      "#AA###BBBB#",
      "#AA###BBCC#",
      "#AA###BBCC#",
      "#AABBBBBCC#",
      "#AABBBCCCC#",
      "###########"
    ],
    start:{x:3.3,z:3.3,yaw:0}
  }
];
