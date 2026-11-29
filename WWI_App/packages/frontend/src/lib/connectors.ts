// #region rayfin:app-owned — copied verbatim by the Rayfin CLI; edit freely.
//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import type {
  ConnectorConfigs,
  ConnectorsRuntime,
} from '@microsoft/rayfin-connectors';
// #endregion rayfin:app-owned

// Owned by the app (generated marker removed): wiring for the read-only
// `wwiwarehouse` connector over the app.* serving tables.
import {
  connectorConfig as wwiwarehouseConfig,
  type WwiwarehouseSchema,
} from '../../../../rayfin/connectors/wwiwarehouse/schema';

export type AppConnectorsSchema = { wwiwarehouse: WwiwarehouseSchema };

export const connectorConfigs = {
  wwiwarehouse: wwiwarehouseConfig,
} satisfies ConnectorConfigs<AppConnectorsSchema>;

export const connectorRuntimes: ConnectorsRuntime = {};
