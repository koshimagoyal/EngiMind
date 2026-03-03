from typing import Any, Dict


class Tool:
    """Represents a callable tool for the MCP orchestrator.

    Subclass or instantiate with an `execute` function that accepts parameters.
    """

    def __init__(self, name: str, description: str, parameters: Dict[str, Any], func):
        self.name = name
        self.description = description
        self.parameters = parameters
        self._func = func

    def execute(self, **kwargs):
        """Execute the underlying function with provided kwargs."""
        return self._func(**kwargs)
