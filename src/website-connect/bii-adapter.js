import { mascotActionCatalog, mascotToolDefinition } from '../mascot/commands.ts';

const actions = ['mascot.actions', 'mascot.targets', 'mascot.status', 'mascot.run', ...mascotActionCatalog.map(action => action.name)];

const { durationMs, text, targetId, x, y } = mascotToolDefinition.parameters.properties;
const object = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
export const mascotManifest = {
  version: 1,
  actions: [
    ...mascotActionCatalog.map(({ id, name, label, detail }) => ({
      id: name, description: label + '. ' + detail,
      inputSchema: id === 'move_to' ? {
        type: 'object',
        oneOf: [object({ targetId }, ['targetId']), object({ x, y }, ['x', 'y'])],
      } : id === 'say' ? object({ text, durationMs }, ['text'])
        : ['stand_still', 'resume_movement'].includes(id) ? object() : object({ durationMs }),
    })),
    { id: 'mascot.targets', description: 'Đọc những mục tiêu hiện có trên trang để lấy targetId.', inputSchema: object() },
    { id: 'mascot.status', description: 'Đọc trạng thái và hành động hiện giờ của nhân vật.', inputSchema: object() },
  ],
};

export function createBiiAdapter(getMascot) {
  return {
    version: mascotManifest.version,
    actions: () => getMascot() ? actions.slice() : [],
    stop: () => getMascot()?.stop(),
    async execute(name, input = {}) {
      const bii = getMascot();
      if (!bii) throw new Error('Bii is unavailable');
      if (name === 'mascot.actions') return { state: 'completed', result: { ...bii.getToolDefinition().parameters, catalog: mascotActionCatalog } };
      if (name === 'mascot.targets') return { state: 'completed', result: bii.getTargets().slice(0, 50) };
      if (name === 'mascot.status') return { state: 'completed', result: bii.getStatus() };
      const action = mascotActionCatalog.find(action => action.name === name);
      if (name !== 'mascot.run' && (!action || !input || typeof input !== 'object' || Array.isArray(input) || Object.hasOwn(input, 'action'))) {
        throw new Error('Invalid Bii action');
      }
      const result = await bii.run(action ? { ...input, action: action.id } : input);
      return { state: result.status === 'completed' ? 'completed' : 'failed', result };
    },
  };
}

if (typeof window !== 'undefined') {
  window.websiteConnectAdapter = createBiiAdapter(() => window.biiMascot);
  window.websiteConnectManifest = mascotManifest;
}
