const actions = ['mascot.actions', 'mascot.targets', 'mascot.status', 'mascot.run'];
window.websiteConnectAdapter = {
  actions: () => window.biiMascot ? actions : [],
  stop: () => window.biiMascot?.stop(),
  async execute(name, input) {
    const bii = window.biiMascot;
    if (!bii) throw new Error('Bii is unavailable');
    if (name === 'mascot.actions') return { state: 'completed', result: bii.getToolDefinition().parameters };
    if (name === 'mascot.targets') return { state: 'completed', result: bii.getTargets().slice(0, 50) };
    if (name === 'mascot.status') return { state: 'completed', result: bii.getStatus() };
    const result = await bii.run(input);
    return { state: result.status === 'completed' ? 'completed' : 'failed', result };
  },
};
