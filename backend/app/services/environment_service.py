
def replace_variables(text: str, variables: dict[str, str]) -> str:
    for key, value in variables.items():
        placeholder = "{{" + key + "}}"
        text = text.replace(placeholder, value)

    return text


def replace_variables_in_data(data, variables):
    if isinstance(data, str):
        return replace_variables(data, variables)

    if isinstance(data, dict):
        return {
            key: replace_variables_in_data(value, variables)
            for key, value in data.items()
        }

    if isinstance(data, list):
        return [
            replace_variables_in_data(item, variables)
            for item in data
        ]

    return data
