// UMD 全局：window.BotSDK = instance（通过 default export 保证）
export { BotSDK as default, BotSDK } from './core/BotSDK'
export type { IBotSDKConfig } from './core/BotSDK'
export type { IPageContext } from './core/ContextStore'
export type { ActionHandler } from './core/ActionRegistry'
export { TourOverlay } from './ui/TourOverlay'
export type { ITourCallbacks } from './ui/TourOverlay'
export type { ITourStep } from '@bot/shared'
