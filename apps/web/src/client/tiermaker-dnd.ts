export function renderTiermakerDndScript(): string {
  return `    let draggedCard = null;
    document.addEventListener('dragstart', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      const card = e.target.closest('.poster-card[draggable="true"]');
      if (!card) return;
      draggedCard = card;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.getAttribute('data-work-id') || '');
      }
    });
    document.addEventListener('dragend', () => {
      if (draggedCard) draggedCard.classList.remove('is-dragging');
      document.querySelectorAll('[data-tier-dropzone]').forEach((z) => z.classList.remove('is-dragover', 'is-drag-over'));
      draggedCard = null;
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('tp:space-idle'));
    });
    if (typeof window !== 'undefined') {
      window.__tpIsTiermakerBusy = () => Boolean(draggedCard || document.querySelector('[data-library-view-panel="tiermaker"][data-tm-dirty="true"]') || Array.from(tmMoveState.values()).some((st) => st.inFlight && st.inFlight.size > 0));
    }
    document.addEventListener('dragover', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      const zone = e.target.closest('[data-tier-dropzone]');
      if (!zone) return;
      e.preventDefault();
      zone.classList.add('is-dragover', 'is-drag-over');
    });
    document.addEventListener('dragleave', (e) => {
      const zone = e.target.closest('[data-tier-dropzone]');
      if (zone && !zone.contains(e.relatedTarget)) {
        zone.classList.remove('is-dragover', 'is-drag-over');
      }
    });
    document.addEventListener('drop', (e) => {
      const tmWorkbench = document.querySelector('[data-library-view-panel="tiermaker"]');
      if (tmWorkbench?.getAttribute('data-is-owner') === 'false') return;
      const zone = e.target.closest('[data-tier-dropzone]');
      if (!zone || !draggedCard) return;
      e.preventDefault();
      zone.classList.remove('is-dragover', 'is-drag-over');
      draggedCard.classList.remove('is-dragging');
      const before = e.target.closest('.poster-card');
      moveTierCard(draggedCard, zone, before, e.clientX);
      draggedCard = null;
    });
`;
}
