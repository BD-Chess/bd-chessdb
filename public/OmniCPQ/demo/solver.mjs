// Deterministic client-side CPQ Constraint & DAG Dependency Solver.
// Pure functional engine: zero network calls, zero randomness, exact audit trail.

function fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).toUpperCase().padStart(8, '0');
}

export function buildDependencyGraph(pkg) {
  const itemMap = new Map(pkg.items.map(it => [it.id, it]));
  const adj = new Map(pkg.items.map(it => [it.id, []]));
  const inDegree = new Map(pkg.items.map(it => [it.id, 0]));
  const edges = [];

  for (const rule of pkg.rules) {
    if (rule.type === 'REQUIRES') {
      // Edge: dependency (to) -> dependent (from), so topological order puts foundations first.
      edges.push({ ruleId: rule.id, type: 'REQUIRES', from: rule.from, to: rule.to });
      adj.get(rule.to)?.push(rule.from);
      inDegree.set(rule.from, (inDegree.get(rule.from) || 0) + 1);
    } else if (rule.type === 'REQUIRES_ANY') {
      for (const target of rule.anyOf) {
        edges.push({ ruleId: rule.id, type: 'REQUIRES_ANY', from: rule.from, to: target });
        adj.get(target)?.push(rule.from);
        inDegree.set(rule.from, (inDegree.get(rule.from) || 0) + 1);
      }
    }
  }

  // Kahn's topological sort with deterministic lexicographic tie-breaking by catalog order.
  const orderIndex = new Map(pkg.items.map((it, idx) => [it.id, idx]));
  const queue = pkg.items.filter(it => (inDegree.get(it.id) || 0) === 0).map(it => it.id);
  const topoOrder = [];
  const depth = new Map(pkg.items.map(it => [it.id, 0]));

  while (queue.length) {
    queue.sort((a, b) => orderIndex.get(a) - orderIndex.get(b));
    const u = queue.shift();
    topoOrder.push(u);
    for (const v of adj.get(u) || []) {
      depth.set(v, Math.max(depth.get(v) || 0, (depth.get(u) || 0) + 1));
      const nextDeg = (inDegree.get(v) || 0) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  const acyclic = topoOrder.length === pkg.items.length;
  return { itemMap, edges, topoOrder: acyclic ? topoOrder : pkg.items.map(i => i.id), depth, acyclic };
}

export function evaluateConfiguration(pkg, selectedIterable, qtyMap = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const graph = buildDependencyGraph(pkg);
  const validIds = new Set(pkg.items.map(i => i.id));
  const selected = new Set([...selectedIterable].filter(id => validIds.has(id)));
  const issues = [];
  let rulesChecked = 0;

  // 1. Group cardinality checks
  for (const g of pkg.groups) {
    rulesChecked++;
    const inGroup = pkg.items.filter(i => i.group === g.id && selected.has(i.id));
    if (inGroup.length < g.min) {
      issues.push({
        id: `CARD-MIN-${g.id}`,
        ruleId: `CARD-${g.id.toUpperCase()}`,
        severity: 'cardinality',
        groupId: g.id,
        sourceIds: [],
        targetIds: g.defaultId ? [g.defaultId] : [],
        title: {
          sl: `Manjka obvezna kategorija: ${g.label.sl}`,
          en: `Missing required category: ${g.label.en}`
        },
        reason: {
          sl: `Skupina »${g.label.sl}« zahteva najmanj ${g.min} izbrano postavko.`,
          en: `Category "${g.label.en}" requires at least ${g.min} selected module.`
        }
      });
    }
    if (inGroup.length > g.max) {
      issues.push({
        id: `CARD-MAX-${g.id}`,
        ruleId: `CARD-${g.id.toUpperCase()}`,
        severity: 'cardinality',
        groupId: g.id,
        sourceIds: inGroup.map(i => i.id),
        targetIds: [],
        title: {
          sl: `Preveč izbranih modulov v kategoriji: ${g.label.sl}`,
          en: `Too many modules selected in category: ${g.label.en}`
        },
        reason: {
          sl: `Skupina »${g.label.sl}« dovoljuje največ ${g.max} modul (izbranih: ${inGroup.length}).`,
          en: `Category "${g.label.en}" allows at most ${g.max} module (currently ${inGroup.length}).`
        }
      });
    }
  }

  // 2. Explicit rule evaluation (CONFLICTS, REQUIRES, REQUIRES_ANY)
  const violatedRuleIds = new Set();
  for (const rule of pkg.rules) {
    rulesChecked++;
    if (rule.type === 'CONFLICTS') {
      if (selected.has(rule.a) && selected.has(rule.b)) {
        violatedRuleIds.add(rule.id);
        const itemA = graph.itemMap.get(rule.a);
        const itemB = graph.itemMap.get(rule.b);
        issues.push({
          id: `${rule.id}-CONFLICT`,
          ruleId: rule.id,
          severity: 'conflict',
          sourceIds: [rule.a, rule.b],
          targetIds: rule.resolve?.add ? [rule.resolve.add] : [],
          title: {
            sl: `Konflikt: ${itemA.name.sl} ✕ ${itemB.name.sl}`,
            en: `Conflict: ${itemA.name.en} ✕ ${itemB.name.en}`
          },
          reason: rule.reason
        });
      }
    } else if (rule.type === 'REQUIRES') {
      if (selected.has(rule.from) && !selected.has(rule.to)) {
        violatedRuleIds.add(rule.id);
        const src = graph.itemMap.get(rule.from);
        const dst = graph.itemMap.get(rule.to);
        issues.push({
          id: `${rule.id}-DEP`,
          ruleId: rule.id,
          severity: 'missing_dep',
          sourceIds: [rule.from],
          targetIds: [rule.to],
          title: {
            sl: `Manjka odvisnost: ${src.name.sl} → ${dst.name.sl}`,
            en: `Missing dependency: ${src.name.en} → ${dst.name.en}`
          },
          reason: rule.reason
        });
      }
    } else if (rule.type === 'REQUIRES_ANY') {
      if (selected.has(rule.from) && !rule.anyOf.some(id => selected.has(id))) {
        violatedRuleIds.add(rule.id);
        const src = graph.itemMap.get(rule.from);
        const optsSl = rule.anyOf.map(id => graph.itemMap.get(id).name.sl).join(' ali ');
        const optsEn = rule.anyOf.map(id => graph.itemMap.get(id).name.en).join(' or ');
        issues.push({
          id: `${rule.id}-ANY`,
          ruleId: rule.id,
          severity: 'missing_dep',
          sourceIds: [rule.from],
          targetIds: [...rule.anyOf],
          title: {
            sl: `Manjka ena od odvisnosti: ${src.name.sl} → (${optsSl})`,
            en: `Missing dependency option: ${src.name.en} → (${optsEn})`
          },
          reason: rule.reason
        });
      }
    }
  }

  // 3. Resource envelope verification (power draw vs capacity)
  rulesChecked++;
  let totalDrawKw = 0;
  let totalCapacityKw = 0;
  for (const id of selected) {
    const it = graph.itemMap.get(id);
    const q = Math.max(1, Math.min(20, Number.isInteger(qtyMap[id]) ? qtyMap[id] : 1));
    totalDrawKw += (it.powerKw || 0) * q;
    totalCapacityKw += (it.capacityKw || 0) * q;
  }
  totalDrawKw = Math.round(totalDrawKw * 100) / 100;
  totalCapacityKw = Math.round(totalCapacityKw * 100) / 100;

  if (totalCapacityKw > 0 && totalDrawKw > totalCapacityKw) {
    // Only add standalone envelope alert if not already surfaced by an explicit power conflict/dep rule
    const alreadyPowerIssue = issues.some(i => i.sourceIds.some(s => s.startsWith('psu-') || s.startsWith('ups-') || s.startsWith('inv-')));
    if (!alreadyPowerIssue) {
      issues.push({
        id: 'ENV-POWER-CAP',
        ruleId: 'R-ENV-PWR',
        severity: 'conflict',
        sourceIds: [...selected].filter(id => (graph.itemMap.get(id).powerKw || 0) > 0),
        targetIds: [],
        title: {
          sl: `Presežena moč napajanja (${totalDrawKw} kW > ${totalCapacityKw} kW)`,
          en: `Power capacity exceeded (${totalDrawKw} kW > ${totalCapacityKw} kW)`
        },
        reason: {
          sl: `Skupna obremenitev izbranih modulov (${totalDrawKw} kW) presega nazivno zmogljivost (${totalCapacityKw} kW).`,
          en: `Combined load (${totalDrawKw} kW) exceeds selected supply capacity (${totalCapacityKw} kW).`
        }
      });
    }
  }

  // 4. Deterministic topologically ordered BOM
  const bomLines = [];
  let subtotal = 0;
  let maxLeadDays = 0;
  for (const id of graph.topoOrder) {
    if (!selected.has(id)) continue;
    const it = graph.itemMap.get(id);
    const qty = Math.max(1, Math.min(20, Number.isInteger(qtyMap[id]) ? qtyMap[id] : 1));
    const lineTotal = it.price * qty;
    subtotal += lineTotal;
    maxLeadDays = Math.max(maxLeadDays, it.leadDays);
    bomLines.push({
      id: it.id,
      sku: it.sku,
      group: it.group,
      layer: graph.depth.get(it.id) || 0,
      name: it.name,
      spec: it.spec,
      unitPrice: it.price,
      qty,
      lineTotal,
      leadDays: it.leadDays,
      powerKw: it.powerKw || 0
    });
  }

  // Transparent public demo tier discount (deterministic, no hidden rules)
  const discountRate = subtotal >= 50000 ? 0.05 : subtotal >= 30000 ? 0.03 : 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const grandTotal = subtotal - discountAmount;
  const integrationDays = bomLines.length > 0 ? Math.min(6, Math.ceil(bomLines.length / 3)) : 0;
  const totalLeadDays = maxLeadDays + integrationDays;

  // Deterministic configuration fingerprint
  const canonicalKey = `${pkg.id}|${bomLines.map(l => `${l.id}:${l.qty}`).join(',')}`;
  const fingerprint = `${pkg.code}-${fnv1aHex(canonicalKey)}`;

  // 5. Node & Edge state annotations for live DAG visualization
  const conflictNodes = new Set();
  const missingNodes = new Set();
  for (const iss of issues) {
    if (iss.severity === 'conflict') iss.sourceIds.forEach(id => conflictNodes.add(id));
    if (iss.severity === 'missing_dep') iss.targetIds.forEach(id => missingNodes.add(id));
  }

  const dagNodes = pkg.items.map(it => {
    let status = 'inactive';
    if (selected.has(it.id)) status = conflictNodes.has(it.id) ? 'conflict' : 'selected';
    else if (missingNodes.has(it.id)) status = 'missing';
    return {
      id: it.id,
      sku: it.sku,
      name: it.name,
      group: it.group,
      layer: graph.depth.get(it.id) || 0,
      status
    };
  });

  const dagEdges = graph.edges.map(e => {
    let status = 'inactive';
    if (selected.has(e.from)) {
      if (e.type === 'REQUIRES') status = selected.has(e.to) ? 'satisfied' : 'violated';
      else if (e.type === 'REQUIRES_ANY') {
        const rule = pkg.rules.find(r => r.id === e.ruleId);
        const anySat = rule.anyOf.some(id => selected.has(id));
        status = selected.has(e.to) ? 'satisfied' : anySat ? 'inactive' : 'violated';
      }
    }
    return { ...e, status };
  });

  // 6. Transparent Manual vs Assisted Quote Time Comparison Model
  // Based directly on exact verified rule count, active BOM items, and conflict complexity.
  const activeCount = bomLines.length;
  const activeDepEdges = dagEdges.filter(e => e.status !== 'inactive').length;
  const issueCount = issues.length;
  const manualMinutes = Math.round((4.0 + activeCount * 1.5 + rulesChecked * 0.85 + activeDepEdges * 0.9 + issueCount * 3.5) * 10) / 10;
  const assistedMinutes = Math.round((0.6 + activeCount * 0.15 + 1.0) * 10) / 10;
  const savedMinutes = Math.max(0, Math.round((manualMinutes - assistedMinutes) * 10) / 10);
  const speedupRatio = assistedMinutes > 0 ? Math.round((manualMinutes / assistedMinutes) * 10) / 10 : 1;

  const t1 = typeof performance !== 'undefined' ? performance.now() : 0;
  const evalMs = Math.max(0.05, Math.round((t1 - t0) * 100) / 100);

  return {
    packageId: pkg.id,
    fingerprint,
    acyclic: graph.acyclic,
    valid: issues.length === 0,
    selectedIds: [...selected],
    issues,
    conflictCount: issues.filter(i => i.severity === 'conflict').length,
    missingDepCount: issues.filter(i => i.severity === 'missing_dep').length,
    cardinalityCount: issues.filter(i => i.severity === 'cardinality').length,
    rulesChecked,
    evalMs,
    power: { drawKw: totalDrawKw, capacityKw: totalCapacityKw },
    bom: {
      lines: bomLines,
      subtotal,
      discountRate,
      discountAmount,
      grandTotal,
      maxLeadDays,
      integrationDays,
      totalLeadDays
    },
    dag: { nodes: dagNodes, edges: dagEdges },
    timeComparison: {
      manualMinutes,
      assistedMinutes,
      savedMinutes,
      speedupRatio,
      activeCount,
      rulesChecked,
      activeDepEdges
    }
  };
}

export function autoResolveConfiguration(pkg, selectedIterable, qtyMap = {}) {
  const itemMap = new Map(pkg.items.map(i => [i.id, i]));
  const groupMap = new Map(pkg.groups.map(g => [g.id, g]));
  const current = new Set([...selectedIterable].filter(id => itemMap.has(id)));
  const actions = [];

  const selectInGroup = (id, ruleId, reason) => {
    const it = itemMap.get(id);
    if (!it) return;
    const grp = groupMap.get(it.group);
    if (grp && grp.max === 1) {
      for (const existingId of [...current]) {
        if (existingId !== id && itemMap.get(existingId)?.group === it.group) {
          current.delete(existingId);
          actions.push({
            type: 'replace',
            ruleId,
            removedId: existingId,
            addedId: id,
            removedName: itemMap.get(existingId).name,
            addedName: it.name,
            reason
          });
          current.add(id);
          return;
        }
      }
    }
    if (!current.has(id)) {
      current.add(id);
      actions.push({ type: 'add', ruleId, addedId: id, addedName: it.name, reason });
    }
  };

  // Fixed-point deterministic propagation (max 20 iterations, guaranteed termination)
  for (let iter = 0; iter < 20; iter++) {
    let changed = false;

    // Step A: Fill missing required groups
    for (const g of pkg.groups) {
      const inGroup = pkg.items.filter(i => i.group === g.id && current.has(i.id));
      if (inGroup.length < g.min && g.defaultId) {
        selectInGroup(g.defaultId, `CARD-${g.id.toUpperCase()}`, {
          sl: `Dodana obvezna osnovna postavka za skupino ${g.label.sl}.`,
          en: `Added required default module for category ${g.label.en}.`
        });
        changed = true;
      } else if (inGroup.length > g.max) {
        // Keep highest-priority items deterministically
        inGroup.sort((a, b) => (b.priority - a.priority) || a.id.localeCompare(b.id));
        for (const drop of inGroup.slice(g.max)) {
          current.delete(drop.id);
          actions.push({
            type: 'remove',
            ruleId: `CARD-${g.id.toUpperCase()}`,
            removedId: drop.id,
            removedName: drop.name,
            reason: {
              sl: `Odstranjen presežni modul v skupini ${g.label.sl}.`,
              en: `Removed excess module in category ${g.label.en}.`
            }
          });
          changed = true;
        }
      }
    }

    // Step B: Resolve CONFLICTS via deterministic resolution strategy
    for (const rule of pkg.rules) {
      if (rule.type === 'CONFLICTS' && current.has(rule.a) && current.has(rule.b)) {
        const res = rule.resolve || {};
        if (res.add) {
          selectInGroup(res.add, rule.id, rule.reason);
          if (res.drop && current.has(res.drop)) current.delete(res.drop);
        } else if (res.drop && current.has(res.drop)) {
          current.delete(res.drop);
          actions.push({
            type: 'remove',
            ruleId: rule.id,
            removedId: res.drop,
            removedName: itemMap.get(res.drop).name,
            reason: rule.reason
          });
        } else {
          // Fallback: drop lower-priority peer
          const ia = itemMap.get(rule.a);
          const ib = itemMap.get(rule.b);
          const victim = ia.priority >= ib.priority ? ib : ia;
          current.delete(victim.id);
          actions.push({
            type: 'remove',
            ruleId: rule.id,
            removedId: victim.id,
            removedName: victim.name,
            reason: rule.reason
          });
        }
        changed = true;
      }
    }

    // Step C: Propagate REQUIRES and REQUIRES_ANY closures
    for (const rule of pkg.rules) {
      if (rule.type === 'REQUIRES' && current.has(rule.from) && !current.has(rule.to)) {
        selectInGroup(rule.to, rule.id, rule.reason);
        changed = true;
      } else if (rule.type === 'REQUIRES_ANY' && current.has(rule.from) && !rule.anyOf.some(id => current.has(id))) {
        selectInGroup(rule.defaultId || rule.anyOf[0], rule.id, rule.reason);
        changed = true;
      }
    }

    if (!changed) break;
  }

  const evaluation = evaluateConfiguration(pkg, current, qtyMap);
  return { selectedIds: [...current], actions, evaluation };
}

export function exportQuoteJSON(pkg, evaluation, lang = 'sl', auditActions = []) {
  return JSON.stringify({
    schema: 'omnicpq.public_sandbox_quote.v1',
    disclaimer: lang === 'sl'
      ? 'Javni demonstracijski izvoz s 100 % generičnimi vzorčnimi podatki (brez poslovnih cenikov).'
      : 'Public sandbox export using 100% generic demonstration data (non-proprietary).',
    generatedAt: new Date().toISOString(),
    package: { id: pkg.id, code: pkg.code, name: pkg.name[lang] },
    fingerprint: evaluation.fingerprint,
    status: evaluation.valid ? 'VALID_ZERO_CONFLICTS' : 'CONFLICTS_PRESENT',
    rulesChecked: evaluation.rulesChecked,
    dagAcyclic: evaluation.acyclic,
    issues: evaluation.issues.map(i => ({
      ruleId: i.ruleId,
      severity: i.severity,
      title: i.title[lang],
      reason: i.reason[lang]
    })),
    bom: evaluation.bom.lines.map(l => ({
      sku: l.sku,
      id: l.id,
      layer: l.layer,
      name: l.name[lang],
      qty: l.qty,
      unitPriceEur: l.unitPrice,
      lineTotalEur: l.lineTotal,
      leadDays: l.leadDays
    })),
    totals: {
      currency: 'EUR',
      subtotal: evaluation.bom.subtotal,
      discountRate: evaluation.bom.discountRate,
      discountAmount: evaluation.bom.discountAmount,
      grandTotal: evaluation.bom.grandTotal,
      estimatedLeadDays: evaluation.bom.totalLeadDays
    },
    powerEnvelopeKw: evaluation.power,
    timeComparisonModel: evaluation.timeComparison,
    autoResolveAudit: auditActions.map(a => ({
      type: a.type,
      ruleId: a.ruleId,
      removed: a.removedId || null,
      added: a.addedId || null,
      reason: a.reason[lang]
    }))
  }, null, 2);
}

export function exportQuoteMarkdown(pkg, evaluation, lang = 'sl', auditActions = []) {
  const sl = lang === 'sl';
  const fmtEur = n => `${n.toLocaleString(sl ? 'sl-SI' : 'en-US')} €`;
  const lines = [
    `# ${sl ? 'OmniCPQ Javni Demo · Ponudba (BOM)' : 'OmniCPQ Public Sandbox · Quote (BOM)'}`,
    '',
    `- **${sl ? 'Paket' : 'Package'}:** ${pkg.name[lang]} (\`${pkg.code}\`)`,
    `- **${sl ? 'Odtis konfiguracije' : 'Config Fingerprint'}:** \`${evaluation.fingerprint}\``,
    `- **${sl ? 'Status preverjanja' : 'Validation Status'}:** ${evaluation.valid ? (sl ? 'VELJAVNO (0 konfliktov)' : 'VALID (0 conflicts)') : (sl ? `ODPRTI KONFLIKTI (${evaluation.issues.length})` : `OPEN ISSUES (${evaluation.issues.length})`)}`,
    `- **${sl ? 'Preverjena pravila (DAG)' : 'Rules Verified (DAG)'}:** ${evaluation.rulesChecked} (${sl ? 'acikličen graf' : 'acyclic DAG'}: ${evaluation.acyclic ? 'PASS' : 'FAIL'})`,
    `- **${sl ? 'Ocenjen dobavni rok' : 'Estimated Lead Time'}:** ${evaluation.bom.totalLeadDays} ${sl ? 'dni' : 'days'}`,
    '',
    `## ${sl ? 'Kosovnica (BOM · topološki vrstni red)' : 'Bill of Materials (BOM · Topological Order)'}`,
    '',
    `| SKU | ${sl ? 'Sloj' : 'Layer'} | ${sl ? 'Modul' : 'Module'} | ${sl ? 'Kol.' : 'Qty'} | ${sl ? 'Cena/enoto' : 'Unit'} | ${sl ? 'Skupaj' : 'Total'} |`,
    '| --- | :---: | --- | :---: | ---: | ---: |',
    ...evaluation.bom.lines.map(l => `| \`${l.sku}\` | L${l.layer} | ${l.name[lang]} | ${l.qty} | ${fmtEur(l.unitPrice)} | ${fmtEur(l.lineTotal)} |`),
    '',
    `## ${sl ? 'Transparentni seštevek' : 'Transparent Pricing Breakdown'}`,
    '',
    `- ${sl ? 'Vmesni seštevek' : 'Subtotal'}: **${fmtEur(evaluation.bom.subtotal)}**`,
    `- ${sl ? 'Demo količinski popust' : 'Demo Volume Tier Discount'} (${Math.round(evaluation.bom.discountRate * 100)} %): **-${fmtEur(evaluation.bom.discountAmount)}**`,
    `- **${sl ? 'Končni znesek' : 'Grand Total'}:** **${fmtEur(evaluation.bom.grandTotal)}**`,
    '',
    `## ${sl ? 'Primerjava časa sestavljanja (parametrični model)' : 'Quote Assembly Time Comparison (Parametric Model)'}`,
    '',
    `- ${sl ? 'Ročno preverjanje pravil' : 'Manual rule cross-check'}: **${evaluation.timeComparison.manualMinutes} min**`,
    `- ${sl ? 'Asistirano (DAG reševalnik)' : 'Assisted (DAG solver)'}: **${evaluation.timeComparison.assistedMinutes} min**`,
    `- ${sl ? 'Prihranek časa' : 'Time saved'}: **${evaluation.timeComparison.savedMinutes} min** (${evaluation.timeComparison.speedupRatio}×)`,
  ];

  if (auditActions.length > 0) {
    lines.push('', `## ${sl ? 'Sled samodejnega reševanja (Auto-Resolve)' : 'Auto-Resolve Audit Trail'}`, '');
    for (const a of auditActions) {
      const desc = a.type === 'replace'
        ? `${a.removedName[lang]} → ${a.addedName[lang]}`
        : a.type === 'add'
          ? `+ ${a.addedName[lang]}`
          : `- ${a.removedName[lang]}`;
      lines.push(`- \`${a.ruleId}\`: **${desc}** — ${a.reason[lang]}`);
    }
  }

  lines.push('', `> ${sl ? 'Opomba: 100 % generični javni demo podatki brez povezave z internimi ceniki.' : 'Note: 100% generic public demonstration data with zero internal pricing links.'}`);
  return lines.join('\n');
}
