"""MCP-style orchestrator to register and run tools.

Generates a tool schema suitable for LLM tool calling and executes
well-formed tool calls (JSON) returned by an LLM.
"""
from typing import Dict, Any, List
import json
from .tool import Tool


class MCPOrchestrator:
    """Register tools and execute structured tool calls from an LLM.

    Methods
    -------
    register_tool(tool: Tool)
    generate_tool_schema() -> List[Dict]
    parse_llm_tool_call(llm_output: str) -> Dict
    execute_tool(call: Dict) -> Dict
    """

    def __init__(self) -> None:
        self.tools: Dict[str, Tool] = {}

    def register_tool(self, tool: Tool) -> None:
        self.tools[tool.name] = tool

    def generate_tool_schema(self) -> List[Dict[str, Any]]:
        schema = []
        for t in self.tools.values():
            schema.append(
                {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.parameters,
                }
            )
        return schema

    def parse_llm_tool_call(self, llm_output: str) -> Dict[str, Any]:
        """Parse an LLM output expected to be JSON describing a tool call.

        Returns a dict like {"name": "tool_name", "parameters": {...}}
        """
        try:
            parsed = json.loads(llm_output)
            if "name" in parsed and "parameters" in parsed:
                return parsed
        except Exception:
            pass
        return {}

    def execute_tool(self, call: Dict[str, Any]) -> Dict[str, Any]:
        name = call.get("name")
        params = call.get("parameters", {})
        tool = self.tools.get(name)
        if not tool:
            return {"error": f"Tool {name} not found", "success": False}
        try:
            out = tool.execute(**params)
            return {"output": out, "success": True}
        except Exception as e:
            return {"error": str(e), "success": False}
