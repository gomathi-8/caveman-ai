import pytest

from backend.engines.compression.engine import LEVELS, compress

SAMPLE = """Hello, I hope you are doing well. I would like you to please summarize the sales report.
The report must not include customer names. The deadline is 12 March 2027 and the budget is $4,500.
The report must not include customer names. Basically, we really need this in order to plan.
Read https://example.com/report?id=42 and keep `total = a  +  b` unchanged. Thank you so much in advance!"""


@pytest.mark.parametrize("level", LEVELS)
def test_critical_details_survive(level):
    out = compress(SAMPLE, level)["text"]
    for detail in ("must not", "12 March 2027", "$4,500", "https://example.com/report?id=42", "`total = a  +  b`"):
        assert detail in out


def test_duplicates_and_filler_removed():
    out = compress(SAMPLE, "balanced")["text"]
    assert out.count("customer names") == 1
    assert "in order to" not in out and "Thank you" not in out


def test_code_block_is_untouched():
    code = "```python\nx  =  1\n\n\n# please just keep the comment\n```"
    assert code in compress(f"Please check this.\n\n{code}", "caveman")["text"]


def test_different_numbers_are_not_duplicates():
    out = compress("The price for plan A is 100 dollars. The price for plan A is 200 dollars.", "aggressive")["text"]
    assert "100" in out and "200" in out


def test_list_lines_stay_separate():
    out = compress("Tasks:\n- clean data\n- train model\n- write report", "balanced")["text"]
    assert out.split("\n") == ["Tasks:", "- clean data", "- train model", "- write report"]


def test_unknown_level():
    with pytest.raises(ValueError):
        compress("hi", "extreme")
