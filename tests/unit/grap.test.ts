import { describe, expect, it } from 'vitest';
import { formatGrapLabel, getGrapStageInfo, resolveGrapStage } from '../../src/domain/grap';

describe('GRAP stage resolver', () => {
  it('resolves exact CAQM GRAP stages from AQI thresholds', () => {
    expect(resolveGrapStage(180)).toBe(0);
    expect(resolveGrapStage(200)).toBe(0);
    expect(resolveGrapStage(201)).toBe(1);
    expect(resolveGrapStage(300)).toBe(1);
    expect(resolveGrapStage(301)).toBe(2);
    expect(resolveGrapStage(400)).toBe(2);
    expect(resolveGrapStage(401)).toBe(3);
    expect(resolveGrapStage(450)).toBe(3);
    expect(resolveGrapStage(451)).toBe(4);
  });

  it('provides localized English and Hindi advisories for each stage', () => {
    const stage4 = getGrapStageInfo(4);
    expect(stage4.citizenActionsEn.length).toBeGreaterThanOrEqual(3);
    expect(stage4.citizenActionsHi.length).toBeGreaterThanOrEqual(3);
    expect(formatGrapLabel(3, 'en')).toBe('GRAP Stage III');
    expect(formatGrapLabel(3, 'hi')).toBe('GRAP चरण III');
  });
});
