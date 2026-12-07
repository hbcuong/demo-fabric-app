import type {
  ConnectorConfigs,
  ConnectorsRuntime,
} from '@microsoft/rayfin-connectors';
import { fabricSemanticModel } from '@microsoft/rayfin-connector-fabric-semanticmodel';
import {
  connectorConfig as resellersalesmodelConfig,
  type ResellersalesmodelSchema,
} from '../../../../rayfin/connectors/resellersalesmodel/schema';

export type AppConnectorsSchema = {
  resellersalesmodel: ResellersalesmodelSchema;
};

export const connectorConfigs = {
  resellersalesmodel: resellersalesmodelConfig,
} satisfies ConnectorConfigs<AppConnectorsSchema>;

// The runtime decodes the Arrow response into the typed query result shape.
export const connectorRuntimes: ConnectorsRuntime = {
  resellersalesmodel: fabricSemanticModel(),
};
