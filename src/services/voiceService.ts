/**
 * Voice API service barrel — split by domain under `src/services/voice/`.
 * Re-exported here so existing `@/services/voiceService` imports keep working unchanged.
 */

export { VOICE_LIVE_URL_MISSING, voiceErrorMessage } from "./voice/errors";
export {
  fetchVoiceTenant,
  updateVoiceTenant,
  createVoiceKey,
  updateVoiceKey,
  revokeVoiceKey,
  fetchVoiceUsage,
  fetchWidgetSnippet,
  upgradeVoicePlan,
  scheduleVoiceDowngrade,
  cancelVoiceDowngrade,
  checkoutVoicePlan,
  isScheduledDowngradeDue,
} from "./voice/tenantService";
export {
  fetchVoiceAgents,
  fetchAgentTemplates,
  fetchVoiceAgent,
  createVoiceAgent,
  updateVoiceAgent,
  deleteVoiceAgent,
  fetchAgentTestToken,
} from "./voice/agentsService";
export {
  fetchVoiceDocuments,
  uploadVoiceDocument,
  deleteVoiceDocument,
  searchVoiceDocuments,
} from "./voice/documentsService";
export {
  fetchVoiceTools,
  fetchVoiceTool,
  createVoiceTool,
  updateVoiceTool,
  deleteVoiceTool,
  testVoiceTool,
  generateVoiceToolParams,
  fetchVoiceConnectors,
  installVoiceConnector,
} from "./voice/toolsService";
export {
  fetchVoiceCalls,
  fetchVoiceCall,
  updateVoiceCall,
  markVoiceCallHandled,
  assignVoiceCall,
  fetchVoiceCallLive,
  fetchVoiceSuperviseToken,
  startOutboundCall,
} from "./voice/callsService";
export {
  fetchVoiceNumbers,
  fetchAvailableVoiceNumbers,
  buyVoiceNumber,
  updateVoiceNumber,
  releaseVoiceNumber,
} from "./voice/numbersService";
