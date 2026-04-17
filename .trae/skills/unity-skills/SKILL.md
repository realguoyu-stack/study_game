---
name: "unity-skills"
description: "Controls Unity Editor via standardized JSON commands. Invoke when user asks to manage Unity scenes, GameObjects, components, materials, or prefabs."
---

# Unity Skills (AI Assistant for Unity Editor)

Unity Skills is a Unity Editor control system designed for AI assistants. It automates various Unity Editor operations by generating standardized JSON command files.

## Workflow
1. **Understand Needs**: Parse the user's natural language instructions.
2. **Generate Command JSON**: Create standardized command files based on requirements.
3. **Write to Pending Queue**: Write commands to `UnityCommands/pending/{id}.json`.
4. **Execute**: Unity Editor listens to this directory and executes the commands.
5. **Read Results**: Read execution results from `UnityCommands/results/{id}.json`.

## Supported Operations
- **GameObject**: `CreateGameObject`, `DeleteGameObject`, `SetTransform`, `SetParent`, `SetActive`
- **Components**: `AddComponent`, `SetComponentProperty`
- **Scene**: `Scene` (new/save/load/saveas)
- **Assets/Materials**: `CreateMaterial`, `SetMaterial`, `CreatePrefab`
- **Lights**: `Light` (create/set)
- **Animator**: `Animator` (createcontroller/addparameter/setparameter/play)
- **UI**: `UI` (create/set)
- **Query**: `GetSceneInfo`, `GetGameObjectInfo`

## Command Format Requirements
All commands must follow this strict JSON format:
```json
{
  "id": "<random_8_char_id>",
  "type": "<CommandType>",
  "timestamp": "<ISO_Timestamp>",
  "parameters": {
    // specific parameters
  }
}
```

## Examples

### Create a Cube
```json
{
  "id": "abc12345",
  "type": "CreateGameObject",
  "timestamp": "2026-01-19T10:30:00Z",
  "parameters": {
    "name": "MyCube",
    "primitiveType": "cube"
  }
}
```

### Add Rigidbody Component
```json
{
  "id": "def67890",
  "type": "AddComponent",
  "timestamp": "2026-01-19T10:30:01Z",
  "parameters": {
    "target": "MyCube",
    "componentType": "Rigidbody"
  }
}
```

### Create and Set Material
```json
{
  "id": "ghi11111",
  "type": "CreateMaterial",
  "timestamp": "2026-01-19T10:30:02Z",
  "parameters": {
    "name": "RedMaterial",
    "folder": "Assets/Materials",
    "shader": "Standard",
    "color": "#FF0000"
  }
}
```