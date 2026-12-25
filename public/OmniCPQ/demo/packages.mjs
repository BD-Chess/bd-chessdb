// 100% generic public demonstration CPQ catalogs (zero confidential or proprietary data).
// Each package defines mutually exclusive groups, selectable add-ons, directed DAG dependency rules,
// conflict rules, resource budgets, and a deterministic conflict demo preset.

export const PACKAGES = Object.freeze([
  {
    id: 'robotics-cell',
    code: 'ROB-CELL',
    name: {
      sl: 'Modularna robotska celica',
      en: 'Modular Robotics Cell'
    },
    tagline: {
      sl: '6-osna industrijska montažna celica s krmilnikom, varnostno zaščito in vidnim sistemom.',
      en: '6-axis industrial assembly workcell with PLC/EtherCAT control, safety enclosure, and vision.'
    },
    defaults: ['arm-6axis-10kg', 'ctrl-std', 'psu-230v', 'safety-curtain', 'estop-dual', 'gripper-servo'],
    conflictPreset: {
      label: {
        sl: 'Sproži testni konflikt (35 kg roka + 230 V + 3D vid + pnevmatsko prijemalo)',
        en: 'Trigger conflict scenario (35 kg arm + 230 V + 3D vision + pneumatic gripper)'
      },
      selected: ['arm-6axis-35kg', 'ctrl-std', 'psu-230v', 'vision-3d', 'gripper-pneu', 'duty-24x7']
    },
    groups: [
      { id: 'arm', min: 1, max: 1, defaultId: 'arm-6axis-10kg', label: { sl: 'Robotska roka', en: 'Robot Arm' } },
      { id: 'controller', min: 1, max: 1, defaultId: 'ctrl-std', label: { sl: 'Krmilnik', en: 'Controller' } },
      { id: 'power', min: 1, max: 1, defaultId: 'psu-230v', label: { sl: 'Napajanje in pogon', en: 'Power & Drive' } },
      { id: 'safety-barrier', min: 1, max: 2, defaultId: 'safety-curtain', label: { sl: 'Varnostna zaščita', en: 'Safety Barrier' } },
      { id: 'safety-core', min: 0, max: 2, label: { sl: 'Varnostna elektronika', en: 'Safety Relay Core' } },
      { id: 'vision', min: 0, max: 2, label: { sl: 'Strojni vid', en: 'Machine Vision' } },
      { id: 'tooling', min: 0, max: 3, label: { sl: 'Prijemalo in pnevmatika', en: 'End-Effector & Air' } },
      { id: 'thermal-ops', min: 0, max: 3, label: { sl: 'Hlajenje in podpora', en: 'Cooling & SLA' } }
    ],
    items: [
      {
        id: 'arm-scara-5kg', sku: 'ROB-ARM-05', group: 'arm', price: 12900, leadDays: 10, powerKw: 1.4, priority: 10,
        name: { sl: 'Hitra SCARA roka (5 kg)', en: 'High-Speed SCARA Arm (5 kg)' },
        spec: { sl: '4-osna pick-&-place, doseg 700 mm, 1,4 kW', en: '4-DOF pick-and-place, 700 mm reach, 1.4 kW' }
      },
      {
        id: 'arm-6axis-10kg', sku: 'ROB-ARM-10', group: 'arm', price: 18400, leadDays: 14, powerKw: 2.2, priority: 20,
        name: { sl: '6-osna roka · srednja (10 kg)', en: '6-Axis Arm · Medium (10 kg)' },
        spec: { sl: '6-DOF, doseg 1300 mm, ponovljivost ±0,03 mm, 2,2 kW', en: '6-DOF, 1300 mm reach, ±0.03 mm repeatability, 2.2 kW' }
      },
      {
        id: 'arm-6axis-35kg', sku: 'ROB-ARM-35', group: 'arm', price: 31200, leadDays: 21, powerKw: 5.8, priority: 40,
        name: { sl: 'Težka 6-osna roka (35 kg)', en: 'Heavy 6-Axis Arm (35 kg)' },
        spec: { sl: '6-DOF, doseg 1850 mm, visok navor, 5,8 kW', en: '6-DOF, 1850 mm reach, high-torque payload, 5.8 kW' }
      },
      {
        id: 'ctrl-std', sku: 'ROB-PLC-STD', group: 'controller', price: 3200, leadDays: 5, powerKw: 0.3, priority: 10,
        name: { sl: 'Standardni PLC krmilnik', en: 'Standard PLC Controller' },
        spec: { sl: 'Cikel 12 ms, 16× DI/DO, Modbus TCP', en: '12 ms scan cycle, 16× DI/DO, Modbus TCP' }
      },
      {
        id: 'ctrl-rt', sku: 'ROB-PLC-RT', group: 'controller', price: 6800, leadDays: 9, powerKw: 0.5, priority: 30,
        name: { sl: 'Realnočasovni EtherCAT krmilnik', en: 'Real-Time EtherCAT Controller' },
        spec: { sl: 'Cikel 1 ms, sinhrona 3D trajektorija, OPC UA', en: '1 ms cycle, synchronous 3D path planner, OPC UA' }
      },
      {
        id: 'psu-230v', sku: 'ROB-PSU-1P', group: 'power', price: 1100, leadDays: 3, powerKw: 0, capacityKw: 3.5, priority: 10,
        name: { sl: 'Enofazni napajalnik 230 V', en: 'Single-Phase 230 V Power Unit' },
        spec: { sl: 'Največja oddana moč 3,5 kW (16 A)', en: 'Max continuous output 3.5 kW (16 A)' }
      },
      {
        id: 'psu-400v', sku: 'ROB-PSU-3P', group: 'power', price: 2950, leadDays: 7, powerKw: 0, capacityKw: 12.0, priority: 30,
        name: { sl: 'Trifazni industrijski pogon 400 V', en: 'Three-Phase 400 V Industrial Drive' },
        spec: { sl: 'Največja oddana moč 12,0 kW, regenerativni zavorni upor', en: 'Max output 12.0 kW with regenerative braking' }
      },
      {
        id: 'safety-curtain', sku: 'ROB-SAF-LC', group: 'safety-barrier', price: 2400, leadDays: 6, powerKw: 0.1, priority: 15,
        name: { sl: 'Optična svetlobna zavesa (Cat.3)', en: 'Optical Light Curtain (Cat.3)' },
        spec: { sl: 'Ločljivost 30 mm, zaščita dostopa do 15 kg', en: '30 mm resolution, access guarding up to 15 kg' }
      },
      {
        id: 'safety-cage', sku: 'ROB-SAF-CG', group: 'safety-barrier', price: 5600, leadDays: 12, powerKw: 0.1, priority: 30,
        name: { sl: 'Zaprt varnostni okvir z zaklepom (Cat.4)', en: 'Interlocked Perimeter Guarding (Cat.4)' },
        spec: { sl: 'Mehanska zaščita + varnostni zaklep vrat, obvezno nad 15 kg', en: 'Mechanical mesh + safety door interlock, required > 15 kg' }
      },
      {
        id: 'estop-dual', sku: 'ROB-SAF-RL', group: 'safety-core', price: 980, leadDays: 3, powerKw: 0.1, priority: 25,
        name: { sl: 'Dvokanalni varnostni rele & E-Stop', en: 'Dual-Channel Safety Relay & E-Stop' },
        spec: { sl: 'PLe / Cat.4 nadzor OSSD in vratnih stikal', en: 'PLe / Cat.4 OSSD and door interlock monitoring' }
      },
      {
        id: 'vision-2d', sku: 'ROB-VIS-2D', group: 'vision', price: 2600, leadDays: 7, powerKw: 0.2, priority: 15,
        name: { sl: '2D kamera za kontrolo pozicije', en: '2D Inspection & Alignment Camera' },
        spec: { sl: '5 MP global-shutter, priložena LED osvetlitev', en: '5 MP global-shutter sensor with ring LED' }
      },
      {
        id: 'vision-3d', sku: 'ROB-VIS-3D', group: 'vision', price: 7900, leadDays: 14, powerKw: 0.4, priority: 35,
        name: { sl: '3D skener za jemanje iz zaboja', en: '3D Structured-Light Bin-Picking Scanner' },
        spec: { sl: '6-DOF oblak točk, zahteva 6-osno roko in EtherCAT', en: '6-DOF point-cloud pose solver; needs 6-axis + EtherCAT' }
      },
      {
        id: 'gripper-pneu', sku: 'ROB-GRP-PN', group: 'tooling', price: 1450, leadDays: 4, powerKw: 0.1, priority: 20,
        name: { sl: 'Pnevmatsko vzporedno prijemalo', en: 'Pneumatic Parallel Gripper' },
        spec: { sl: 'Sila 420 N pri 6 bar, zahteva pripravno enoto zraka', en: '420 N grip force at 6 bar; requires air manifold' }
      },
      {
        id: 'gripper-servo', sku: 'ROB-GRP-SV', group: 'tooling', price: 3100, leadDays: 8, powerKw: 0.2, priority: 25,
        name: { sl: 'Električno servo prijemalo', en: 'Electric Servo Gripper' },
        spec: { sl: 'Programirljiv hod in sila, brez stisnjenega zraka', en: 'Programmable stroke & force, oil-free electric actuation' }
      },
      {
        id: 'air-prep', sku: 'ROB-AIR-FRL', group: 'tooling', price: 890, leadDays: 3, powerKw: 0.1, priority: 22,
        name: { sl: 'Pripravna enota zraka FRL + ventili', en: 'Compressed Air FRL & Valve Manifold' },
        spec: { sl: 'Filter-regulator 5 µm, mehki zagon in varnostni izpust', en: '5 µm filter-regulator, soft-start dump valve' }
      },
      {
        id: 'duty-24x7', sku: 'ROB-OPS-247', group: 'thermal-ops', price: 1200, leadDays: 2, powerKw: 0.2, priority: 30,
        name: { sl: 'Neprekinjen režim 24/7 (visoka obremenitev)', en: 'Continuous 24/7 High-Duty Profile' },
        spec: { sl: 'Ojačani kabelski paketi in mazalni cikel za 3 izmene', en: 'High-flex dress pack & 3-shift lubrication calibration' }
      },
      {
        id: 'chiller-loop', sku: 'ROB-THM-HX', group: 'thermal-ops', price: 1950, leadDays: 8, powerKw: 0.6, priority: 24,
        name: { sl: 'Aktivni izmenjevalnik toplote omarice', en: 'Active Drive Cabinet Heat Exchanger' },
        spec: { sl: 'Hlajenje krmilne omare do 45 °C okolice', en: 'Closed-loop cabinet cooling rated to 45 °C ambient' }
      },
      {
        id: 'sla-remote', sku: 'ROB-SLA-8H', group: 'thermal-ops', price: 1800, leadDays: 1, powerKw: 0, priority: 10,
        name: { sl: 'Oddaljena diagnostika & odziv 8 h', en: 'Remote Telemetry & 8h SLA Pack' },
        spec: { sl: '12-mesečna naročnina na preventivni nadzor vibracij', en: '12-month predictive vibration monitoring subscription' }
      }
    ],
    rules: [
      {
        id: 'R-ROB-01', type: 'REQUIRES', from: 'arm-6axis-35kg', to: 'psu-400v',
        reason: {
          sl: 'Težka 35 kg roka (5,8 kW) presega enofazno omejitev 230 V in zahteva trifazni pogon 400 V.',
          en: 'Heavy 35 kg arm (5.8 kW) exceeds single-phase 230 V capacity and requires the 400 V three-phase drive.'
        }
      },
      {
        id: 'R-ROB-02', type: 'REQUIRES', from: 'arm-6axis-35kg', to: 'safety-cage',
        reason: {
          sl: 'Nosilnost nad 15 kg po varnostnem pravilu zahteva zaprt varnostni okvir Cat.4.',
          en: 'Payloads above 15 kg mandate interlocked Cat.4 perimeter guarding.'
        }
      },
      {
        id: 'R-ROB-03', type: 'REQUIRES', from: 'arm-6axis-35kg', to: 'ctrl-rt',
        reason: {
          sl: 'Dinamično vodenje težke roke zahteva 1 ms realnočasovni EtherCAT krmilnik.',
          en: 'High-inertia motion compensation requires the 1 ms Real-Time EtherCAT controller.'
        }
      },
      {
        id: 'R-ROB-04', type: 'REQUIRES', from: 'safety-cage', to: 'estop-dual',
        reason: {
          sl: 'Varnostni zaklep vrat mora biti vezan na dvokanalni varnostni rele PLe / Cat.4.',
          en: 'Interlocked perimeter doors must terminate in a dual-channel PLe / Cat.4 safety relay.'
        }
      },
      {
        id: 'R-ROB-05', type: 'REQUIRES', from: 'safety-curtain', to: 'estop-dual',
        reason: {
          sl: 'Optična zavesa zahteva dvokanalni varnostni rele za nadzor OSSD izhodov.',
          en: 'Optical light curtain OSSD outputs require a dual-channel safety relay.'
        }
      },
      {
        id: 'R-ROB-06', type: 'REQUIRES', from: 'vision-3d', to: 'ctrl-rt',
        reason: {
          sl: '3D skener zahteva sinhrono izmenjavo koordinat prek EtherCAT krmilnika.',
          en: '3D bin-picking scanner requires synchronous pose streaming via the Real-Time EtherCAT controller.'
        }
      },
      {
        id: 'R-ROB-07', type: 'REQUIRES', from: 'gripper-pneu', to: 'air-prep',
        reason: {
          sl: 'Pnevmatsko prijemalo ne more delovati brez pripravne enote zraka FRL in ventilskega otoka.',
          en: 'Pneumatic gripper requires the compressed air FRL and valve manifold.'
        }
      },
      {
        id: 'R-ROB-08', type: 'REQUIRES', from: 'duty-24x7', to: 'chiller-loop',
        reason: {
          sl: 'Neprekinjen režim 24/7 zahteva aktivno hlajenje pogonske omarice.',
          en: 'Continuous 24/7 operation requires the active drive cabinet heat exchanger.'
        }
      },
      {
        id: 'R-ROB-09', type: 'CONFLICTS', a: 'arm-6axis-35kg', b: 'psu-230v',
        resolve: { drop: 'psu-230v', add: 'psu-400v' },
        reason: {
          sl: 'Napajalnik 230 V (max 3,5 kW) ne zmore zagnati 35 kg roke (5,8 kW).',
          en: '230 V power unit (max 3.5 kW) cannot drive the 35 kg arm (5.8 kW).'
        }
      },
      {
        id: 'R-ROB-10', type: 'CONFLICTS', a: 'vision-3d', b: 'ctrl-std',
        resolve: { drop: 'ctrl-std', add: 'ctrl-rt' },
        reason: {
          sl: 'Standardni PLC (12 ms) ne podpira sinhronizacije 3D oblaka točk; potreben je EtherCAT krmilnik.',
          en: 'Standard PLC (12 ms scan) cannot sync 3D point-cloud trajectories; EtherCAT controller required.'
        }
      },
      {
        id: 'R-ROB-11', type: 'CONFLICTS', a: 'vision-3d', b: 'arm-scara-5kg',
        resolve: { drop: 'arm-scara-5kg', add: 'arm-6axis-10kg' },
        reason: {
          sl: '4-osna SCARA roka nima 6 prostostnih stopenj za 3D jemanje iz zaboja.',
          en: '4-DOF SCARA kinematics cannot execute 6-DOF 3D bin-picking trajectories.'
        }
      },
      {
        id: 'R-ROB-12', type: 'CONFLICTS', a: 'gripper-pneu', b: 'gripper-servo',
        resolve: { drop: 'gripper-pneu' },
        reason: {
          sl: 'Ena prirobnica roke sprejme le eno aktivno prijemalo (pnevmatsko ALI servo).',
          en: 'A single robot tool flange supports only one active gripper (pneumatic OR servo).'
        }
      }
    ]
  },

  {
    id: 'server-cluster',
    code: 'SRV-CLU',
    name: {
      sl: 'Strežniški gručni komplet',
      en: 'Server Cluster Kit'
    },
    tagline: {
      sl: 'Lokalna računska gruča z omrežjem, shrambo, UPS napajanjem in hlajenjem omare.',
      en: 'On-premise modular compute cluster with RDMA fabric, flash storage, UPS, and rack cooling.'
    },
    defaults: ['node-4x-cpu', 'net-10g', 'stor-sata', 'ups-6kva', 'cool-air', 'pdu-dual'],
    conflictPreset: {
      label: {
        sl: 'Sproži testni konflikt (AI vozlišča + 10GbE + NVMe + 6 kVA UPS + zračna omara + HA)',
        en: 'Trigger conflict scenario (AI nodes + 10GbE + NVMe + 6 kVA UPS + air rack + HA)'
      },
      selected: ['node-2x-gpu', 'net-10g', 'stor-nvme', 'ups-6kva', 'cool-air', 'sla-ha']
    },
    groups: [
      { id: 'compute', min: 1, max: 1, defaultId: 'node-4x-cpu', label: { sl: 'Računska vozlišča', en: 'Compute Nodes' } },
      { id: 'fabric', min: 1, max: 1, defaultId: 'net-10g', label: { sl: 'Omrežna hrbtenica', en: 'Interconnect Fabric' } },
      { id: 'storage', min: 1, max: 1, defaultId: 'stor-sata', label: { sl: 'Podatkovna shramba', en: 'Storage Array' } },
      { id: 'ups', min: 1, max: 1, defaultId: 'ups-6kva', label: { sl: 'Brezprekinitveno napajanje', en: 'UPS Power' } },
      { id: 'rack', min: 1, max: 1, defaultId: 'cool-air', label: { sl: 'Omara in hlajenje', en: 'Rack & Cooling' } },
      { id: 'resilience', min: 0, max: 4, label: { sl: 'Redundanca in varnost', en: 'Resilience & Backup' } }
    ],
    items: [
      {
        id: 'node-4x-cpu', sku: 'SRV-NOD-CPU4', group: 'compute', price: 22400, leadDays: 10, powerKw: 3.2, priority: 20,
        name: { sl: '4× dvoprocesorska vozlišča CPU', en: '4× Dual-Socket CPU Nodes' },
        spec: { sl: '256 jeder skupno, 2 TB ECC RAM, 3,2 kW', en: '256 cores total, 2 TB ECC RAM, 3.2 kW' }
      },
      {
        id: 'node-2x-gpu', sku: 'SRV-NOD-ACC2', group: 'compute', price: 38600, leadDays: 18, powerKw: 11.4, priority: 40,
        name: { sl: '2× gostotni AI pospeševalni vozlišči', en: '2× High-Density AI Accelerator Nodes' },
        spec: { sl: '8× podatkovni pospeševalniki, visoka toplotna gostota, 11,4 kW', en: '8× data-center accelerators, high thermal density, 11.4 kW' }
      },
      {
        id: 'net-10g', sku: 'SRV-NET-10G', group: 'fabric', price: 3400, leadDays: 5, powerKw: 0.4, priority: 10,
        name: { sl: 'Par 10GbE ToR stikal', en: 'Dual 10GbE ToR Switch Pair' },
        spec: { sl: '2× 24 vrat SFP+, standardni Ethernet', en: '2× 24-port SFP+, standard Ethernet switching' }
      },
      {
        id: 'net-100g', sku: 'SRV-NET-100G', group: 'fabric', price: 11800, leadDays: 12, powerKw: 0.9, priority: 35,
        name: { sl: 'Par 100GbE RDMA stikal', en: 'Dual 100GbE RDMA Fabric Pair' },
        spec: { sl: 'RoCEv2 brez izgub, nizka zakasnitev za AI in NVMe-oF', en: 'Lossless RoCEv2 low-latency fabric for AI & NVMe-oF' }
      },
      {
        id: 'stor-sata', sku: 'SRV-STR-SAS', group: 'storage', price: 6200, leadDays: 6, powerKw: 0.6, priority: 15,
        name: { sl: 'Deljeno polje SAS/SATA (64 TB)', en: 'Shared SAS/SATA Array (64 TB)' },
        spec: { sl: 'RAID-6, iSCSI/NFS, namenjeno splošnim obremenitvam', en: 'RAID-6, iSCSI/NFS for general workloads' }
      },
      {
        id: 'stor-nvme', sku: 'SRV-STR-NVME', group: 'storage', price: 16400, leadDays: 11, powerKw: 1.1, priority: 32,
        name: { sl: 'All-Flash NVMe-oF polje (96 TB)', en: 'All-Flash NVMe-oF Array (96 TB)' },
        spec: { sl: '40 GB/s prepustnosti, zahteva 100GbE RDMA omrežje', en: '40 GB/s throughput; requires 100GbE RDMA fabric' }
      },
      {
        id: 'ups-6kva', sku: 'SRV-UPS-06', group: 'ups', price: 2800, leadDays: 4, powerKw: 0, capacityKw: 5.4, priority: 10,
        name: { sl: 'Online UPS 6 kVA (230 V)', en: 'Online UPS 6 kVA (230 V)' },
        spec: { sl: 'Uporabna moč 5,4 kW, 12 min avtonomije pri 80 %', en: '5.4 kW real power rating, 12 min runtime at 80%' }
      },
      {
        id: 'ups-20kva', sku: 'SRV-UPS-20', group: 'ups', price: 9400, leadDays: 14, powerKw: 0, capacityKw: 18.0, priority: 35,
        name: { sl: 'Redundantni trifazni UPS 20 kVA', en: 'Redundant 20 kVA 3-Phase UPS' },
        spec: { sl: 'Uporabna moč 18,0 kW, N+1 moduli, zahteva A+B PDU', en: '18.0 kW output, N+1 modules; requires A+B PDUs' }
      },
      {
        id: 'cool-air', sku: 'SRV-RCK-AIR', group: 'rack', price: 2900, leadDays: 5, powerKw: 0.2, priority: 10,
        name: { sl: '42U zračno hlajena omara', en: '42U Perforated Airflow Rack' },
        spec: { sl: 'Pasivno hlajenje do največ 9 kW toplotne obremenitve', en: 'Passive aisle airflow rated up to 9 kW thermal load' }
      },
      {
        id: 'cool-rdhx', sku: 'SRV-RCK-RDHX', group: 'rack', price: 8700, leadDays: 15, powerKw: 0.8, priority: 35,
        name: { sl: '42U omara z vodnim izmenjevalnikom vrat', en: '42U Rear-Door Heat Exchanger Rack' },
        spec: { sl: 'Aktivno odvajanje do 28 kW toplotne moči', en: 'Active thermal extraction rated up to 28 kW' }
      },
      {
        id: 'pdu-dual', sku: 'SRV-PDU-AB', group: 'resilience', price: 1650, leadDays: 4, powerKw: 0, priority: 25,
        name: { sl: 'Dvojne merjene letve PDU (A + B)', en: 'Dual Metered Rack PDUs (A + B)' },
        spec: { sl: 'Ločena napajalna veja A/B z daljinskim merjenjem', en: 'Independent A+B power feeds with per-outlet telemetry' }
      },
      {
        id: 'ha-quorum', sku: 'SRV-HA-QRM', group: 'resilience', price: 1400, leadDays: 4, powerKw: 0.1, priority: 24,
        name: { sl: 'Neodvisno kvorum vozlišče & BMC', en: 'Out-of-Band Quorum & BMC Witness' },
        spec: { sl: 'Preprečuje split-brain ob izpadu ene veje gruče', en: 'Prevents split-brain during cluster partition events' }
      },
      {
        id: 'backup-tape', sku: 'SRV-BKP-IMM', group: 'resilience', price: 5800, leadDays: 9, powerKw: 0.4, priority: 15,
        name: { sl: 'Nespremenljiva varnostna kopija (Air-Gap)', en: 'Immutable Air-Gapped Backup Appliance' },
        spec: { sl: 'WORM posnetki z avtomatsko preverbo SHA-256', en: 'WORM snapshots with scheduled SHA-256 verification' }
      },
      {
        id: 'sla-ha', sku: 'SRV-SLA-HA', group: 'resilience', price: 2900, leadDays: 2, powerKw: 0, priority: 30,
        name: { sl: 'Paket visoke razpoložljivosti (99,95 %)', en: 'High-Availability 99.95% Cluster Pack' },
        spec: { sl: 'Avtomatski preklop, zahteva kvorum + dvojni PDU', en: 'Automated failover; requires quorum witness + dual PDUs' }
      }
    ],
    rules: [
      {
        id: 'R-SRV-01', type: 'REQUIRES', from: 'node-2x-gpu', to: 'ups-20kva',
        reason: {
          sl: 'AI vozlišči porabita 11,4 kW in presegata zmogljivost 6 kVA UPS (5,4 kW).',
          en: 'Dual AI nodes draw 11.4 kW and exceed the 6 kVA UPS (5.4 kW limit).'
        }
      },
      {
        id: 'R-SRV-02', type: 'REQUIRES', from: 'node-2x-gpu', to: 'cool-rdhx',
        reason: {
          sl: 'Toplotna gostota nad 11 kW zahteva 42U omaro z aktivnim izmenjevalnikom vrat.',
          en: 'Rack thermal load above 11 kW requires the Rear-Door Heat Exchanger rack.'
        }
      },
      {
        id: 'R-SRV-03', type: 'REQUIRES', from: 'node-2x-gpu', to: 'net-100g',
        reason: {
          sl: 'Kolektivna sinhronizacija med AI vozlišči zahteva 100GbE RDMA hrbtenico.',
          en: 'Multi-node AI collective sync requires the 100GbE RDMA fabric.'
        }
      },
      {
        id: 'R-SRV-04', type: 'REQUIRES', from: 'stor-nvme', to: 'net-100g',
        reason: {
          sl: 'All-Flash NVMe-oF shramba zahteva 100GbE RoCEv2 omrežje brez izgub.',
          en: 'All-Flash NVMe-oF storage requires lossless 100GbE RDMA switching.'
        }
      },
      {
        id: 'R-SRV-05', type: 'REQUIRES', from: 'ups-20kva', to: 'pdu-dual',
        reason: {
          sl: 'Redundantni 20 kVA trifazni UPS zahteva dvojne napajalne letve PDU (A + B).',
          en: 'Redundant 20 kVA 3-phase UPS requires dual A+B metered rack PDUs.'
        }
      },
      {
        id: 'R-SRV-06', type: 'REQUIRES', from: 'sla-ha', to: 'ha-quorum',
        reason: {
          sl: 'Visoka razpoložljivost 99,95 % zahteva neodvisno kvorum vozlišče proti split-brain stanju.',
          en: '99.95% HA failover requires an out-of-band quorum witness to prevent split-brain.'
        }
      },
      {
        id: 'R-SRV-07', type: 'REQUIRES', from: 'sla-ha', to: 'pdu-dual',
        reason: {
          sl: 'Paket visoke razpoložljivosti zahteva ločeni napajalni veji A + B.',
          en: 'High-Availability SLA requires dual independent A+B power distribution.'
        }
      },
      {
        id: 'R-SRV-08', type: 'CONFLICTS', a: 'node-2x-gpu', b: 'ups-6kva',
        resolve: { drop: 'ups-6kva', add: 'ups-20kva' },
        reason: {
          sl: '6 kVA UPS se pri zagonu AI vozlišč takoj preobremeni (11,4 kW > 5,4 kW).',
          en: '6 kVA UPS immediately overloads under dual AI nodes (11.4 kW > 5.4 kW).'
        }
      },
      {
        id: 'R-SRV-09', type: 'CONFLICTS', a: 'node-2x-gpu', b: 'cool-air',
        resolve: { drop: 'cool-air', add: 'cool-rdhx' },
        reason: {
          sl: 'Pasivna zračna omara (max 9 kW) povzroči toplotno dušenje AI vozlišč.',
          en: 'Passive airflow rack (max 9 kW) causes thermal throttling on AI nodes.'
        }
      },
      {
        id: 'R-SRV-10', type: 'CONFLICTS', a: 'stor-nvme', b: 'net-10g',
        resolve: { drop: 'net-10g', add: 'net-100g' },
        reason: {
          sl: '10GbE stikala nimajo lossless RDMA podpore za NVMe-oF shrambo.',
          en: '10GbE switches lack lossless RDMA required by the NVMe-oF array.'
        }
      },
      {
        id: 'R-SRV-11', type: 'CONFLICTS', a: 'node-2x-gpu', b: 'net-10g',
        resolve: { drop: 'net-10g', add: 'net-100g' },
        reason: {
          sl: '10GbE hrbtenica ustvari ozko grlo za sinhronizacijo AI pospeševalnikov.',
          en: '10GbE fabric bottlenecks multi-node AI accelerator sync.'
        }
      }
    ]
  },

  {
    id: 'solar-microgrid',
    code: 'SOL-MGR',
    name: {
      sl: 'Solarni mikrosistem',
      en: 'Solar Microgrid System'
    },
    tagline: {
      sl: 'Poslovni hibridni fotovoltaični sistem z baterijskim hranilnikom, otočnim stikalom in EMS.',
      en: 'Commercial hybrid PV microgrid with LFP battery storage, islanding transfer switch, and EMS.'
    },
    defaults: ['pv-15kw', 'inv-15kw', 'bess-20kwh', 'spd-dc', 'ems-ctrl'],
    conflictPreset: {
      label: {
        sl: 'Sproži testni konflikt (40 kWp PV + 15 kW razsmernik + 80 kWh BESS + otočni način + EV)',
        en: 'Trigger conflict scenario (40 kWp PV + 15 kW inverter + 80 kWh BESS + islanding + EV)'
      },
      selected: ['pv-40kw', 'inv-15kw', 'bess-80kwh', 'offgrid-mode', 'ev-22kw']
    },
    groups: [
      { id: 'pv', min: 1, max: 1, defaultId: 'pv-15kw', label: { sl: 'Fotovoltaično polje', en: 'PV Solar Array' } },
      { id: 'inverter', min: 1, max: 1, defaultId: 'inv-15kw', label: { sl: 'Hibridni razsmernik', en: 'Hybrid Inverter' } },
      { id: 'bess', min: 0, max: 1, label: { sl: 'Baterijski hranilnik (BESS)', en: 'Battery Storage (BESS)' } },
      { id: 'protection', min: 0, max: 3, label: { sl: 'Zaščita in nadzor baterije', en: 'Protection & BMS' } },
      { id: 'control', min: 0, max: 4, label: { sl: 'Upravljanje, otočnost in EV', en: 'EMS, Islanding & EV' } }
    ],
    items: [
      {
        id: 'pv-15kw', sku: 'SOL-PV-15', group: 'pv', price: 11200, leadDays: 7, powerKw: 15, priority: 15,
        name: { sl: '15 kWp bifacialno PV polje', en: '15 kWp Bifacial PV Array' },
        spec: { sl: '32× 470 Wp moduli, konstrukcija za ravno streho', en: '32× 470 Wp modules with flat-roof racking' }
      },
      {
        id: 'pv-40kw', sku: 'SOL-PV-40', group: 'pv', price: 26800, leadDays: 14, powerKw: 40, priority: 40,
        name: { sl: '40 kWp poslovno strešno polje', en: '40 kWp Commercial Roof Array' },
        spec: { sl: '86× 470 Wp moduli, zahteva 50 kW razsmernik in DC zaščito', en: '86× 470 Wp modules; requires 50 kW inverter & DC protection' }
      },
      {
        id: 'inv-15kw', sku: 'SOL-INV-15', group: 'inverter', price: 3900, leadDays: 5, powerKw: 0, capacityKw: 18, priority: 10,
        name: { sl: '15 kW hibridni razsmernik', en: '15 kW Hybrid Inverter' },
        spec: { sl: '2× MPPT do 18 kWp DC, nizkonapetostna BESS vrata', en: '2× MPPT up to 18 kWp DC, low-voltage BESS port' }
      },
      {
        id: 'inv-50kw', sku: 'SOL-INV-50', group: 'inverter', price: 10500, leadDays: 12, powerKw: 0, capacityKw: 60, priority: 35,
        name: { sl: '50 kW trifazni hibridni razsmernik', en: '50 kW 3-Phase Hybrid Inverter' },
        spec: { sl: '4× MPPT do 60 kWp DC, visokonapetostno BESS vodilo', en: '4× MPPT up to 60 kWp DC, high-voltage BESS bus' }
      },
      {
        id: 'bess-20kwh', sku: 'SOL-BES-20', group: 'bess', price: 7400, leadDays: 7, powerKw: 0, priority: 20,
        name: { sl: '20 kWh LFP baterijski sklop', en: '20 kWh LFP Battery Rack' },
        spec: { sl: '6000 ciklov pri 80 % DoD, vgrajen lokalni BMS', en: '6,000 cycles at 80% DoD, integrated local BMS' }
      },
      {
        id: 'bess-80kwh', sku: 'SOL-BES-80', group: 'bess', price: 24900, leadDays: 16, powerKw: 0, priority: 38,
        name: { sl: '80 kWh visokonapetostni BESS', en: '80 kWh High-Voltage Commercial BESS' },
        spec: { sl: 'Visokonapetostna omara, zahteva HV BMS in 50 kW razsmernik', en: 'HV cabinet; requires HV BMS & 50 kW inverter' }
      },
      {
        id: 'bms-hv', sku: 'SOL-BMS-HV', group: 'protection', price: 2300, leadDays: 6, powerKw: 0.1, priority: 26,
        name: { sl: 'Visokonapetostni BMS & toplotni nadzor', en: 'High-Voltage BMS & Thermal Monitor' },
        spec: { sl: 'Celično balansiranje + zaščita pred pregrevanjem HV verige', en: 'Cell balancing + thermal runaway early detection' }
      },
      {
        id: 'spd-dc', sku: 'SOL-SPD-RSD', group: 'protection', price: 1350, leadDays: 3, powerKw: 0, priority: 24,
        name: { sl: 'Prenapetostna zaščita DC/AC & hitri izklop', en: 'DC/AC Surge & Rapid Shutdown Kit' },
        spec: { sl: 'Tip 1+2 SPD + požarno stikalo strehe (obvezno >= 30 kWp)', en: 'Type 1+2 SPD + roof firefighter rapid shutdown (>= 30 kWp)' }
      },
      {
        id: 'ats-island', sku: 'SOL-ATS-ISL', group: 'control', price: 2650, leadDays: 8, powerKw: 0.1, priority: 26,
        name: { sl: 'Avtomatsko otočno preklopno stikalo (ATS)', en: 'Automatic Islanding Transfer Switch (ATS)' },
        spec: { sl: 'Varni odklop od omrežja v < 20 ms ob izpadu', en: 'Safe anti-islanding grid disconnect in < 20 ms' }
      },
      {
        id: 'ems-ctrl', sku: 'SOL-EMS-EDG', group: 'control', price: 1750, leadDays: 4, powerKw: 0.1, priority: 25,
        name: { sl: 'Lokalni energijski krmilnik (Edge EMS)', en: 'Edge Energy Management Controller (EMS)' },
        spec: { sl: 'Dinamično rezanje konic, nadzor EV in prioritetnih bremen', en: 'Dynamic peak-shaving, EV load balancing & load shedding' }
      },
      {
        id: 'ev-22kw', sku: 'SOL-EV-22D', group: 'control', price: 3400, leadDays: 6, powerKw: 0, priority: 20,
        name: { sl: 'Dvojna 22 kW pametna EV polnilnica', en: 'Dual 22 kW Smart EV Charger' },
        spec: { sl: 'Polnjenje iz presežkov PV, zahteva Edge EMS za dinamični tok', en: 'PV-surplus charging; requires Edge EMS for dynamic limits' }
      },
      {
        id: 'offgrid-mode', sku: 'SOL-MOD-BLK', group: 'control', price: 1100, leadDays: 2, powerKw: 0, priority: 30,
        name: { sl: 'Polni otočni režim (Black-Start)', en: 'Full Black-Start Islanding Profile' },
        spec: { sl: 'Samostojno napajanje ob mrku; zahteva BESS, ATS in EMS', en: 'Autonomous outage backup; requires BESS, ATS, and EMS' }
      }
    ],
    rules: [
      {
        id: 'R-SOL-01', type: 'REQUIRES', from: 'pv-40kw', to: 'inv-50kw',
        reason: {
          sl: '40 kWp PV polje presega 18 kWp mejo 15 kW razsmernika in zahteva 50 kW razsmernik.',
          en: '40 kWp PV array exceeds the 18 kWp limit of the 15 kW inverter; 50 kW inverter required.'
        }
      },
      {
        id: 'R-SOL-02', type: 'REQUIRES', from: 'pv-40kw', to: 'spd-dc',
        reason: {
          sl: 'Poslovna polja >= 30 kWp zahtevajo prenapetostno zaščito DC/AC in hitri požarni izklop.',
          en: 'Commercial arrays >= 30 kWp require DC/AC surge protection and rapid shutdown.'
        }
      },
      {
        id: 'R-SOL-03', type: 'REQUIRES', from: 'bess-80kwh', to: 'bms-hv',
        reason: {
          sl: '80 kWh visokonapetostni BESS zahteva namenski HV BMS in toplotni nadzor.',
          en: '80 kWh HV battery storage requires the dedicated High-Voltage BMS & thermal monitor.'
        }
      },
      {
        id: 'R-SOL-04', type: 'REQUIRES', from: 'bess-80kwh', to: 'inv-50kw',
        reason: {
          sl: 'Visokonapetostno DC vodilo 80 kWh baterije je združljivo le s 50 kW trifaznim razsmernikom.',
          en: '80 kWh HV BESS DC bus requires the 50 kW 3-phase hybrid inverter.'
        }
      },
      {
        id: 'R-SOL-05', type: 'REQUIRES', from: 'offgrid-mode', to: 'ats-island',
        reason: {
          sl: 'Otočno delovanje ob izpadu omrežja zahteva avtomatsko ločilno stikalo ATS.',
          en: 'Black-start islanding mandates an automatic grid-disconnect transfer switch (ATS).'
        }
      },
      {
        id: 'R-SOL-06', type: 'REQUIRES', from: 'offgrid-mode', to: 'ems-ctrl',
        reason: {
          sl: 'Uravnavanje bremen v otočnem režimu zahteva lokalni Edge EMS krmilnik.',
          en: 'Islanding load-shedding requires the local Edge EMS controller.'
        }
      },
      {
        id: 'R-SOL-07', type: 'REQUIRES_ANY', from: 'offgrid-mode', anyOf: ['bess-20kwh', 'bess-80kwh'], defaultId: 'bess-20kwh',
        reason: {
          sl: 'Otočni režim brez baterijskega hranilnika (20 kWh ali 80 kWh) ne more tvoriti referenčne mreže.',
          en: 'Black-start islanding requires at least one BESS (20 kWh or 80 kWh) for grid forming.'
        }
      },
      {
        id: 'R-SOL-08', type: 'REQUIRES', from: 'ev-22kw', to: 'ems-ctrl',
        reason: {
          sl: 'Dvojna 22 kW EV polnilnica zahteva Edge EMS za dinamično omejevanje priključne moči.',
          en: 'Dual 22 kW EV charger requires Edge EMS for dynamic grid-current limiting.'
        }
      },
      {
        id: 'R-SOL-09', type: 'CONFLICTS', a: 'pv-40kw', b: 'inv-15kw',
        resolve: { drop: 'inv-15kw', add: 'inv-50kw' },
        reason: {
          sl: '15 kW razsmernik ni združljiv s 40 kWp PV poljem (preobremenitev MPPT).',
          en: '15 kW inverter is incompatible with the 40 kWp PV array (MPPT overload).'
        }
      },
      {
        id: 'R-SOL-10', type: 'CONFLICTS', a: 'bess-80kwh', b: 'inv-15kw',
        resolve: { drop: 'inv-15kw', add: 'inv-50kw' },
        reason: {
          sl: '15 kW razsmernik ima nizkonapetostna vrata in ne podpira 80 kWh HV BESS.',
          en: '15 kW inverter only exposes a low-voltage port and cannot attach 80 kWh HV BESS.'
        }
      }
    ]
  }
]);

export function getPackageById(id) {
  return PACKAGES.find(p => p.id === id) || PACKAGES[0];
}
