import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DetailPanelPortal } from './LeadDetailPanel';

describe('리드 상세 패널 레이어', () => {
  it('상단 헤더의 stacking context에 가리지 않도록 document.body에 렌더링한다', () => {
    const { container } = render(
      <div data-testid="stacking-parent" className="relative z-10">
        <DetailPanelPortal>
          <aside data-testid="detail-panel">상세 패널</aside>
        </DetailPanelPortal>
      </div>
    );

    const panel = screen.getByTestId('detail-panel');
    expect(container.querySelector('[data-testid="detail-panel"]')).toBeNull();
    expect(panel.parentElement).toBe(document.body);
  });
});
