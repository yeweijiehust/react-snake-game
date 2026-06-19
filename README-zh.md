# 贪吃蛇

经典贪吃蛇小游戏，基于 **React** + **Vite** + **TypeScript** 构建。

## 功能特性

- **Canvas 渲染** — 60fps 流畅游戏画面
- **rAF 游戏循环** — 使用 `requestAnimationFrame` + 时间累加器保证稳定的游戏节奏
- **递增难度** — 每吃 5 个食物自动加速一次
- **键盘控制** — 方向键 + WASD
- **中英文切换** — 自动检测浏览器语言，支持手动切换
- **游戏历史** — 自动保存最近 20 局记录到 localStorage
- **单元测试** — 45+ 个测试用例覆盖核心逻辑和存储

## 快速开始

```bash
npm install
npm run dev
```

## 命令说明

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | TypeScript 检查 + 生产构建 |
| `npm test` | 运行单元测试 |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run lint` | ESLint 代码检查 |
| `npm run preview` | 预览生产构建 |

## 操作说明

| 操作 | 按键 |
|------|------|
| 开始游戏 | 空格键 |
| 向上移动 | `↑` / `W` |
| 向下移动 | `↓` / `S` |
| 向左移动 | `←` / `A` |
| 向右移动 | `→` / `D` |
| 重新开始 | 空格 / 回车，或点击"再来一局" |

吃到红色食物即可增长身体并获得 1 分。每得 5 分游戏速度会提升。不要撞墙或撞到自己！

## 技术栈

- **React** 19 — UI 框架
- **Vite** 8 — 构建工具
- **TypeScript** 6 — 类型安全
- **Vitest** 4 — 单元测试
- **Canvas API** — 游戏渲染

## 项目结构

```
src/
├── game/
│   ├── types.ts          # 类型定义
│   ├── constants.ts      # 游戏常量（网格、速度、颜色）
│   ├── engine.ts         # 纯函数游戏逻辑
│   ├── engine.test.ts    # 游戏逻辑单元测试
│   ├── storage.ts        # localStorage 读写
│   └── storage.test.ts   # 存储单元测试
├── components/
│   ├── Game.tsx          # 游戏主组件
│   └── HistoryModal.tsx  # 历史记录弹窗
├── hooks/
│   ├── useGameLoop.ts    # rAF + 时间累加器 hook
│   └── useLocale.tsx     # 国际化上下文 & 语言切换
├── locales/
│   ├── types.ts          # 翻译键类型
│   ├── en.ts             # 英文字典
│   └── zh.ts             # 中文字典
├── App.tsx               # 根组件
├── App.css               # 样式
└── main.tsx              # 入口文件
```
