"""Per-node execution handlers for pipeline runtime."""

from __future__ import annotations

import asyncio
import json
import operator
import re
from typing import Any

import httpx

JsonValue = Any


def _values(data: dict[str, Any]) -> dict[str, Any]:
    raw = data.get("values")
    return raw if isinstance(raw, dict) else {}


def _kv_to_dict(pairs: Any) -> dict[str, str]:
    if not isinstance(pairs, list):
        return {}
    out: dict[str, str] = {}
    for item in pairs:
        if not isinstance(item, dict):
            continue
        key = str(item.get("key", "")).strip()
        if not key:
            continue
        out[key] = str(item.get("value", ""))
    return out


def _coerce_number(value: Any, default: float = 0.0) -> float:
    if value is None:
        return default
    if isinstance(value, bool):
        return float(int(value))
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value).strip())
    except (TypeError, ValueError):
        return default


_COMPARATORS = {
    "==": operator.eq,
    "!=": operator.ne,
    ">=": operator.ge,
    "<=": operator.le,
    ">": operator.gt,
    "<": operator.lt,
}


def _parse_literal(token: str) -> Any:
    text = token.strip()
    if text in {"true", "True"}:
        return True
    if text in {"false", "False"}:
        return False
    if text in {"null", "None"}:
        return None
    if (text.startswith('"') and text.endswith('"')) or (
        text.startswith("'") and text.endswith("'")
    ):
        return text[1:-1]
    try:
        if "." in text:
            return float(text)
        return int(text)
    except ValueError:
        return text


def evaluate_simple_expression(expression: str, scope: dict[str, Any]) -> bool:
    """Evaluate a small boolean expression over named scope values."""
    expr = expression.strip()
    if not expr:
        return False

    # Support a && b / a || b by splitting once (left-associative enough for demos)
    for combinator, combiner in (("&&", all), ("||", any)):
        if combinator in expr:
            parts = [p.strip() for p in expr.split(combinator)]
            return combiner(evaluate_simple_expression(p, scope) for p in parts)

    if expr.startswith("!") and " " not in expr[1:].strip():
        inner = expr[1:].strip()
        if inner in scope:
            return not bool(scope[inner])
        return not bool(_parse_literal(inner))

    for symbol, op_fn in _COMPARATORS.items():
        if symbol in expr:
            left_s, right_s = expr.split(symbol, 1)
            left_key = left_s.strip()
            left = scope[left_key] if left_key in scope else _parse_literal(left_key)
            right = _parse_literal(right_s)
            try:
                return bool(op_fn(left, right))
            except TypeError:
                return bool(op_fn(str(left), str(right)))

    if expr in scope:
        return bool(scope[expr])
    return bool(_parse_literal(expr))


def render_template(template: str, variables: dict[str, Any]) -> str:
    pattern = re.compile(r"\{\{\s*([A-Za-z_$][\w$]*)\s*\}\}")

    def repl(match: re.Match[str]) -> str:
        key = match.group(1)
        if key not in variables or variables[key] is None:
            return ""
        value = variables[key]
        if isinstance(value, (dict, list)):
            return json.dumps(value)
        return str(value)

    return pattern.sub(repl, template)


async def run_input(
    values: dict[str, Any],
    wired: dict[str, Any],
    runtime_inputs: dict[str, Any],
) -> dict[str, Any]:
    name = str(values.get("name") or "input")
    if name in runtime_inputs:
        value = runtime_inputs[name]
    elif "value" in wired:
        value = wired["value"]
    else:
        value = values.get("defaultValue", "")
    required = bool(values.get("required", False))
    if required and (value is None or value == ""):
        raise ValueError(f"Required input '{name}' is missing")
    return {"value": value}


async def run_output(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    return {"value": wired.get("value", values.get("defaultValue"))}


async def run_text(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    template = str(values.get("template") or "")
    return {"output": render_template(template, wired)}


async def run_math(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    op = str(values.get("operation") or "add")
    a = _coerce_number(
        wired["a"] if "a" in wired else values.get("constantA", 0),
    )
    b = _coerce_number(
        wired["b"] if "b" in wired else values.get("constantB", 0),
    )
    if op == "add":
        result = a + b
    elif op == "subtract":
        result = a - b
    elif op == "multiply":
        result = a * b
    elif op == "divide":
        if b == 0:
            raise ValueError("Division by zero")
        result = a / b
    elif op == "power":
        result = a**b
    elif op == "max":
        result = max(a, b)
    elif op == "min":
        result = min(a, b)
    elif op == "abs":
        result = abs(a)
    elif op == "round":
        result = round(a)
    else:
        raise ValueError(f"Unsupported math operation: {op}")
    if isinstance(result, float) and result.is_integer():
        result = int(result)
    return {"result": result}


async def run_conditional(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    mode = str(values.get("mode") or "expression")
    value = wired.get("value")
    if mode == "truthy_input":
        passed = bool(wired.get("condition"))
    else:
        expression = str(values.get("expression") or "value == true")
        passed = evaluate_simple_expression(expression, {"value": value, **wired})
    return {
        "true_path": value if passed else None,
        "false_path": None if passed else value,
    }


async def run_filter(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    data = wired.get("data")
    mode = str(values.get("mode") or "expression")
    on_empty = str(values.get("onEmpty") or "pass")

    filtered: Any
    rejected: Any = None

    if mode == "pickKeys":
        keys = [k.strip() for k in str(values.get("keys") or "").split(",") if k.strip()]
        if isinstance(data, dict):
            filtered = {k: data[k] for k in keys if k in data}
            rejected = {k: v for k, v in data.items() if k not in filtered}
        elif isinstance(data, list):
            filtered = [
                {k: item[k] for k in keys if isinstance(item, dict) and k in item}
                for item in data
            ]
            rejected = []
        else:
            filtered = {}
    elif mode == "jsonPath":
        # Minimal path support: $.key or $.key[*] style first-level / list
        path = str(values.get("path") or "$")
        filtered = _simple_json_path(data, path)
        rejected = None
    else:
        rule = str(values.get("rule") or "item")
        if isinstance(data, list):
            kept: list[Any] = []
            dropped: list[Any] = []
            for item in data:
                local: dict[str, Any] = {"item": item, "value": item}
                expr = rule
                if isinstance(item, dict):
                    local.update(item)
                    expr = re.sub(r"\bitem\.([A-Za-z_][\w]*)", r"\1", rule)
                if evaluate_simple_expression(expr, local):
                    kept.append(item)
                else:
                    dropped.append(item)
            filtered, rejected = kept, dropped
        else:
            local = {"item": data, "value": data}
            expr = rule
            if isinstance(data, dict):
                local.update(data)
                expr = re.sub(r"\bitem\.([A-Za-z_][\w]*)", r"\1", rule)
            filtered = data if evaluate_simple_expression(expr, local) else None
            rejected = None if filtered is not None else data


    if (
        on_empty == "drop"
        and (
            filtered is None
            or filtered == []
            or filtered == {}
        )
    ):
        return {"filtered": None, "rejected": rejected}
    return {"filtered": filtered, "rejected": rejected}


def _simple_json_path(data: Any, path: str) -> Any:
    if path in {"$", ""}:
        return data
    current = data
    tokens = path.lstrip("$").lstrip(".").split(".")
    for token in tokens:
        if not token:
            continue
        if token.endswith("[*]"):
            key = token[:-3]
            if key:
                if not isinstance(current, dict):
                    return None
                current = current.get(key)
            if not isinstance(current, list):
                return None
            continue
        m = re.fullmatch(r"([A-Za-z_][\w]*)\[(\d+)\]", token)
        if m:
            key, idx = m.group(1), int(m.group(2))
            if not isinstance(current, dict):
                return None
            current = current.get(key)
            if not isinstance(current, list) or idx >= len(current):
                return None
            current = current[idx]
            continue
        if isinstance(current, dict):
            current = current.get(token)
        else:
            return None
    return current


async def run_delay(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    duration = _coerce_number(values.get("duration", 0), 0)
    unit = str(values.get("unit") or "ms")
    jitter = _coerce_number(values.get("jitterMs", 0), 0)
    multiplier = {"ms": 0.001, "s": 1.0, "m": 60.0}.get(unit, 0.001)
    seconds = max(0.0, duration * multiplier + jitter / 1000.0)
    # Cap sleeps in tests/runtime to keep demos responsive
    await asyncio.sleep(min(seconds, 30.0))
    return {"value": wired.get("value")}


async def run_http(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    method = str(values.get("method") or "GET").upper()
    url = str(wired["url"] if "url" in wired else values.get("url") or "")
    if not url or url == "https://":
        raise ValueError("HTTP node requires a valid URL")

    headers = _kv_to_dict(values.get("headers"))
    params = _kv_to_dict(values.get("queryParams"))
    auth_type = str(values.get("authType") or "none")
    if auth_type == "bearer":
        token = str(values.get("authToken") or "")
        if token:
            headers["Authorization"] = f"Bearer {token}"
    elif auth_type == "basic":
        # httpx basic auth
        pass
    elif auth_type == "apiKey":
        header_name = str(values.get("apiKeyHeader") or "X-API-Key")
        headers[header_name] = str(values.get("apiKeyValue") or "")

    content_type = str(values.get("contentType") or "none")
    body = wired["body"] if "body" in wired else values.get("body")
    timeout_ms = _coerce_number(values.get("timeoutMs", 30000), 30000)
    follow = bool(values.get("followRedirects", True))

    auth = None
    if auth_type == "basic":
        auth = (
            str(values.get("username") or ""),
            str(values.get("password") or ""),
        )

    request_kwargs: dict[str, Any] = {
        "method": method,
        "url": url,
        "headers": headers,
        "params": params,
        "timeout": timeout_ms / 1000.0,
        "follow_redirects": follow,
        "auth": auth,
    }

    if method in {"POST", "PUT", "PATCH", "DELETE"} and body not in (None, ""):
        if content_type == "application/json":
            headers.setdefault("Content-Type", "application/json")
            if isinstance(body, (dict, list)):
                request_kwargs["json"] = body
            else:
                try:
                    request_kwargs["json"] = json.loads(str(body))
                except json.JSONDecodeError:
                    request_kwargs["content"] = str(body)
        elif content_type == "application/x-www-form-urlencoded":
            headers.setdefault("Content-Type", content_type)
            if isinstance(body, dict):
                request_kwargs["data"] = body
            else:
                request_kwargs["content"] = str(body)
        else:
            if content_type not in {"none", ""}:
                headers.setdefault("Content-Type", content_type)
            request_kwargs["content"] = (
                json.dumps(body) if isinstance(body, (dict, list)) else str(body)
            )

    async with httpx.AsyncClient() as client:
        response = await client.request(**request_kwargs)

    response_body: Any
    try:
        response_body = response.json()
    except Exception:
        response_body = response.text

    return {
        "response": {
            "status": response.status_code,
            "headers": dict(response.headers),
            "body": response_body,
        }
    }


async def run_llm(values: dict[str, Any], wired: dict[str, Any]) -> dict[str, Any]:
    provider = str(values.get("provider") or "openai")
    api_key = str(values.get("apiKey") or "").strip()
    if not api_key:
        raise ValueError(
            "LLM node requires an API key in Advanced settings to execute"
        )

    model = str(values.get("model") or "gpt-4o-mini")
    if model == "custom":
        model = str(values.get("customModel") or "").strip()
        if not model:
            raise ValueError("Custom model id is required")

    system_prompt = (
        wired["system"] if "system" in wired else values.get("systemPrompt", "")
    )
    user_prompt = (
        wired["prompt"] if "prompt" in wired else values.get("userPrompt", "")
    )
    if user_prompt in (None, ""):
        raise ValueError("LLM node requires a user prompt (field or wired prompt handle)")

    temperature = _coerce_number(values.get("temperature", 0.7), 0.7)
    max_tokens = int(_coerce_number(values.get("maxTokens", 1024), 1024))
    response_format = str(values.get("responseFormat") or "text")
    base_url = str(values.get("baseUrl") or "").rstrip("/")

    if provider in {"openai", "azure_openai", "custom"}:
        endpoint = base_url or "https://api.openai.com/v1"
        url = f"{endpoint}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        if provider == "azure_openai":
            headers["api-key"] = api_key
        payload: dict[str, Any] = {
            "model": model,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "messages": [
                {"role": "system", "content": str(system_prompt or "")},
                {"role": "user", "content": str(user_prompt)},
            ],
        }
        if response_format == "json":
            payload["response_format"] = {"type": "json_object"}
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code >= 400:
            raise ValueError(f"LLM provider error ({resp.status_code}): {resp.text[:400]}")
        body = resp.json()
        text = body["choices"][0]["message"]["content"]
        return {"response": text}

    if provider == "anthropic":
        endpoint = base_url or "https://api.anthropic.com"
        url = f"{endpoint}/v1/messages"
        headers = {
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "system": str(system_prompt or ""),
            "messages": [{"role": "user", "content": str(user_prompt)}],
        }
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code >= 400:
            raise ValueError(f"LLM provider error ({resp.status_code}): {resp.text[:400]}")
        body = resp.json()
        blocks = body.get("content") or []
        text = "".join(
            block.get("text", "") for block in blocks if isinstance(block, dict)
        )
        return {"response": text}

    raise ValueError(f"Unsupported LLM provider: {provider}")


async def execute_node(
    node_type: str,
    data: dict[str, Any],
    wired: dict[str, Any],
    runtime_inputs: dict[str, Any],
) -> dict[str, Any]:
    values = _values(data)
    if node_type == "input":
        return await run_input(values, wired, runtime_inputs)
    if node_type == "output":
        return await run_output(values, wired)
    if node_type == "text":
        return await run_text(values, wired)
    if node_type == "math":
        return await run_math(values, wired)
    if node_type == "conditional":
        return await run_conditional(values, wired)
    if node_type == "filter":
        return await run_filter(values, wired)
    if node_type == "delay":
        return await run_delay(values, wired)
    if node_type == "http":
        return await run_http(values, wired)
    if node_type == "llm":
        return await run_llm(values, wired)
    raise ValueError(f"Unsupported node type for execution: {node_type}")
