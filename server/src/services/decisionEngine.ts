import {
  AUTHORITY_NON_DISPATCH_DISCLAIMER,
  CATEGORY_LABELS,
  EMERGENCY_CONTACTS_BY_CATEGORY,
  type DecisionEvaluation,
  type DecisionRuleMatch,
  type FilteredInstruction,
  type GeminiExtractionResult,
  type IncidentCategory,
  type SafetyNotice,
  type UrgencyLevel,
} from '@sanket/shared';

interface DecisionContext {
  rawDescription: string;
  manualLocation: string | null;
  hasCoordinates: boolean;
  hasMediaAttachments: boolean;
  classificationSource?: 'gemini_confirmed' | 'deterministic_override' | 'user_corrected';
}

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

const CRITICAL_HAZARD_PATTERNS: Array<{ regex: RegExp; ruleId: string; title: string; reason: string }> = [
  {
    regex: /\b(unconscious|not breathing|cardiac|trapped|pinned|bleeding heavily|severe injury|fatal|death)\b/i,
    ruleId: 'URG-CRIT-LIFE',
    title: 'Immediate Life-Threatening Trauma Indicator',
    reason: 'Report references trapped, unconscious, or severely injured individuals.',
  },
  {
    regex: /\b(explosion|gas leak|live wire|downed power line|electrocution|chemical spill|engulfed|spreading fire)\b/i,
    ruleId: 'URG-CRIT-HAZARD',
    title: 'Active Explosive / Electrical / Fire Escalation Indicator',
    reason: 'Report mentions high-consequence secondary hazards (gas, live electricity, active fire spread, or chemical risk).',
  },
  {
    regex: /\b(submerged|swept away|rising rapidly|flash flood|building collapse|roof collapse)\b/i,
    ruleId: 'URG-CRIT-COLLAPSE-FLOOD',
    title: 'Imminent Structural or Flash-Flood Threat',
    reason: 'Report indicates structural collapse or life-threatening flood conditions.',
  },
];

const HIGH_URGENCY_PATTERNS: Array<{ regex: RegExp; ruleId: string; title: string; reason: string }> = [
  {
    regex: /\b(injured|injury|collision|crash|smoke|sparks|sparking|fire|waterlogging|stranded|fuel leak)\b/i,
    ruleId: 'URG-HIGH-ACTIVE',
    title: 'Active Public Safety or Injury Risk',
    reason: 'Report describes active collision, smoke/sparks, fuel leak, or stranded individuals.',
  },
];

const CATEGORY_SIGNAL_RULES: Array<{
  category: IncidentCategory;
  regex: RegExp;
  ruleId: string;
}> = [
  {
    category: 'fire_safety',
    regex: /\b(fire|flames|smoke|transformer|sparking|gas leak|explosion|burning)\b/i,
    ruleId: 'CAT-FIRE',
  },
  {
    category: 'road_accident',
    regex: /\b(accident|collision|crash|pileup|hit and run|overturned|motorbike|highway|flyover)\b/i,
    ruleId: 'CAT-ROAD',
  },
  {
    category: 'flooding_weather',
    regex: /\b(flood|waterlogging|cloudburst|underpass.*water|submerged|cyclone|landslide|storm)\b/i,
    ruleId: 'CAT-FLOOD',
  },
  {
    category: 'infrastructure',
    regex: /\b(sinkhole|cave[- ]?in|pothole|broken pipe|water main|bridge crack|streetlight|manhole|power pole)\b/i,
    ruleId: 'CAT-INFRA',
  },
  {
    category: 'public_service',
    regex: /\b(outage|blackout|water supply|sewage|garbage|hospital|ambulance delay|ration|public transport)\b/i,
    ruleId: 'CAT-CIVIC',
  },
];

const UNSAFE_INSTRUCTION_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  {
    regex: /\b(enter|go inside|run into)\b.*\b(burning|smoke[- ]filled|collapsed|building)\b/i,
    reason: 'Removed unsafe instruction advising civilians to enter a burning or unstable structure.',
  },
  {
    regex: /\b(touch|move|pull|pick up|handle)\b.*\b(live wire|power line|downed cable|electrical)\b/i,
    reason: 'Removed unsafe instruction involving contact with potentially energized electrical lines.',
  },
  {
    regex: /\b(move|drag|lift|pull out)\b.*\b(injured|victim|spinal|neck|unconscious)\b/i,
    reason: 'Removed unsafe instruction to move potentially spine-injured victims without medical training (unless immediate fire/explosion threat exists).',
  },
  {
    regex: /\b(drive|walk|wade)\b.*\b(through|across)\b.*\b(floodwater|flood water|rushing water|submerged)\b/i,
    reason: 'Removed unsafe instruction advising crossing moving or deep floodwater.',
  },
  {
    regex: /\b(pour water on)\b.*\b(electrical|transformer|oil|grease)\b/i,
    reason: 'Removed hazardous instruction to apply water to electrical or fuel fires.',
  },
  {
    regex: /\b(authorities have been contacted|police are on the way|ambulance dispatched)\b/i,
    reason: 'Removed false assurance claiming authorities were contacted.',
  },
];

function maxUrgency(a: UrgencyLevel, b: UrgencyLevel): UrgencyLevel {
  return (URGENCY_RANK[a] ?? 0) >= (URGENCY_RANK[b] ?? 0) ? a : b;
}

function buildActionExplanation(action: string, category: IncidentCategory): {
  action: string;
  why: string;
  safe_for_civilians: boolean;
} {
  const lower = action.toLowerCase();
  if (/112|100|101|108|1077|emergency|call|helpline/.test(lower)) {
    return {
      action,
      why: `Direct official dispatch is required for ${CATEGORY_LABELS[category]} risks because SANKET AI cannot contact responders automatically.`,
      safe_for_civilians: true,
    };
  }
  if (/distance|evacuate|cordon|avoid|keep clear|barricade|warning/.test(lower)) {
    return {
      action,
      why: 'Maintaining safe standoff distance reduces secondary injury from traffic, electricity, smoke, or structural instability.',
      safe_for_civilians: true,
    };
  }
  if (/photo|document|note|landmark|share|report/.test(lower)) {
    return {
      action,
      why: 'Accurate landmark and timestamp details speed up municipal or emergency responder routing without placing bystanders at risk.',
      safe_for_civilians: true,
    };
  }
  return {
    action,
    why: `Supports safe civilian coordination for ${CATEGORY_LABELS[category]}.`,
    safe_for_civilians: true,
  };
}

function buildCategoryDefaultActions(category: IncidentCategory, urgency: UrgencyLevel): string[] {
  const defaults: string[] = [];
  if (urgency === 'critical' || urgency === 'high') {
    defaults.push('Call national emergency helpline 112 (or category-specific emergency number) immediately from a safe location.');
  }
  switch (category) {
    case 'road_accident':
      defaults.push('Keep a safe distance from oncoming traffic and leaking fuel; warn approaching drivers only from a protected shoulder.');
      break;
    case 'fire_safety':
      defaults.push('Move upwind away from smoke, sparks, or electrical equipment and keep bystanders clear.');
      break;
    case 'flooding_weather':
      defaults.push('Avoid entering moving or deep floodwater and stay clear of submerged poles or open drains.');
      break;
    case 'infrastructure':
      defaults.push('Mark or avoid the damaged perimeter from a safe sidewalk and submit exact landmark details to local civic authorities.');
      break;
    case 'public_service':
      defaults.push('Document the outage scope, duration, and affected area before escalating to the municipal or utility helpline.');
      break;
    default:
      defaults.push('Verify immediate personal safety first, then share clear location landmarks with local community coordinators.');
  }
  return defaults;
}

export function evaluateIncidentDecision(
  extraction: GeminiExtractionResult,
  context: DecisionContext,
): DecisionEvaluation {
  const combinedText = [
    context.rawDescription,
    extraction.summary,
    ...extraction.reported_facts,
  ].join(' ');

  const triggeredRules: DecisionRuleMatch[] = [];
  let finalCategory: IncidentCategory = extraction.incident_type;
  let classificationSource: DecisionEvaluation['classification_source'] =
    context.classificationSource ?? 'gemini_confirmed';

  // 1. Deterministic category verification if Gemini returned 'other' despite explicit domain signals
  if (finalCategory === 'other' && classificationSource !== 'user_corrected') {
    for (const rule of CATEGORY_SIGNAL_RULES) {
      if (rule.regex.test(combinedText)) {
        finalCategory = rule.category;
        classificationSource = 'deterministic_override';
        triggeredRules.push({
          rule_id: rule.ruleId,
          title: `Deterministic Category Match (${CATEGORY_LABELS[rule.category]})`,
          reason: `Keywords in the report matched ${rule.category} while AI initially selected "other".`,
          impact: `Reclassified incident to ${rule.category}.`,
        });
        break;
      }
    }
  } else {
    triggeredRules.push({
      rule_id: 'CAT-ALIGNED',
      title: `Category Confirmed (${CATEGORY_LABELS[finalCategory]})`,
      reason: `Incident category "${finalCategory}" aligns with deterministic domain taxonomy.`,
      impact: 'Maintained primary classification.',
    });
  }

  // 2. Deterministic urgency escalation rules (never silently downgrade user-corrected urgency unless explicit)
  let finalUrgency: UrgencyLevel = extraction.urgency;

  for (const pattern of CRITICAL_HAZARD_PATTERNS) {
    if (pattern.regex.test(combinedText)) {
      const escalated = maxUrgency(finalUrgency, 'critical');
      if (escalated !== finalUrgency || finalUrgency === 'critical') {
        finalUrgency = escalated;
        triggeredRules.push({
          rule_id: pattern.ruleId,
          title: pattern.title,
          reason: pattern.reason,
          impact: 'Enforced CRITICAL urgency tier.',
        });
      }
    }
  }

  if (finalUrgency !== 'critical') {
    for (const pattern of HIGH_URGENCY_PATTERNS) {
      if (pattern.regex.test(combinedText)) {
        const escalated = maxUrgency(finalUrgency, 'high');
        if (escalated !== finalUrgency || finalUrgency === 'high') {
          finalUrgency = escalated;
          triggeredRules.push({
            rule_id: pattern.ruleId,
            title: pattern.title,
            reason: pattern.reason,
            impact: 'Enforced minimum HIGH urgency tier.',
          });
        }
      }
    }
  }

  // 3. Deterministic missing-information audit
  const missingChecks = new Set<string>(extraction.missing_information);
  const hasLocation =
    Boolean(context.manualLocation) ||
    Boolean(extraction.location?.raw_text) ||
    context.hasCoordinates;

  if (!hasLocation) {
    missingChecks.add('Exact street address, landmark, or GPS coordinates');
    triggeredRules.push({
      rule_id: 'MISS-LOC',
      title: 'Missing Actionable Location',
      reason: 'Neither a street/landmark description nor GPS coordinates were confirmed.',
      impact: 'Flagged location as a blocking coordination gap.',
    });
  }

  if (!/\b(\d{1,2}:\d{2}|am|pm|just now|minutes? ago|hours? ago|today|morning|evening|night)\b/i.test(combinedText)) {
    missingChecks.add('Approximate time when the incident started or was observed');
  }

  if (
    (finalCategory === 'road_accident' || finalCategory === 'fire_safety') &&
    !/\b(injur|unharmed|no one hurt|casualt|trapped|safe)\b/i.test(combinedText)
  ) {
    missingChecks.add('Whether anyone is injured, trapped, or requires medical attention');
  }

  if (!context.hasMediaAttachments && extraction.confidence !== null && extraction.confidence < 0.65) {
    missingChecks.add('Corroborating photo, document, or second witness confirmation');
  }

  // 4. Safety restriction filter on recommended actions
  const safeActions: string[] = [];
  const filteredUnsafe: FilteredInstruction[] = [];

  for (const action of extraction.recommended_actions) {
    const matchedUnsafe = UNSAFE_INSTRUCTION_PATTERNS.find((pattern) => pattern.regex.test(action));
    if (matchedUnsafe) {
      filteredUnsafe.push({
        original: action,
        reason: matchedUnsafe.reason,
      });
      triggeredRules.push({
        rule_id: 'SAFE-FILTER',
        title: 'Safety Guardrail Filtered AI Recommendation',
        reason: matchedUnsafe.reason,
        impact: 'Removed hazardous or misleading instruction before display.',
      });
    } else {
      safeActions.push(action);
    }
  }

  if (safeActions.length === 0) {
    safeActions.push(...buildCategoryDefaultActions(finalCategory, finalUrgency));
    triggeredRules.push({
      rule_id: 'SAFE-FALLBACK',
      title: 'Deterministic Safe-Action Fallback Applied',
      reason: 'Ensured at least one verified safe civilian action is presented.',
      impact: 'Added deterministic safety guidance.',
    });
  }

  const safetyNotices: SafetyNotice[] = [
    {
      level: finalUrgency === 'critical' || finalUrgency === 'high' ? 'critical' : 'caution',
      message: AUTHORITY_NON_DISPATCH_DISCLAIMER,
    },
  ];

  if (finalCategory === 'fire_safety' || /\b(electrical|transformer|wire|gas)\b/i.test(combinedText)) {
    safetyNotices.push({
      level: 'caution',
      message:
        'Keep clear of downed electrical lines, transformers, smoke plumes, and suspected gas leaks. Never attempt untrained electrical or chemical firefighting.',
    });
  }

  return {
    final_incident_type: finalCategory,
    final_urgency: finalUrgency,
    classification_source: classificationSource,
    triggered_rules: triggeredRules,
    action_explanations: safeActions.map((action) => buildActionExplanation(action, finalCategory)),
    missing_information_checks: Array.from(missingChecks),
    filtered_unsafe_instructions: filteredUnsafe,
    emergency_contacts: EMERGENCY_CONTACTS_BY_CATEGORY[finalCategory],
    safety_notices: safetyNotices,
    authority_disclaimer: AUTHORITY_NON_DISPATCH_DISCLAIMER,
  };
}
