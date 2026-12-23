# /// script
# requires-python = ">=3.11"
# dependencies = ["pcbasic==2.0.8"]
# ///
"""Records what the original BASIC programs calculate, by running them in the PC-BASIC emulator.

    uv run test/fixtures/generate.py

Only the menus and "press a key" prompts are stubbed out. Inputs where the original crashes are left out.
"""
import json
import random
import re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from pcbasic import Session

HERE = Path(__file__).parent
ORIGINAL = HERE.parent.parent / "original"
GREGORIAN = "JANUARY FEBRUARY MARCH APRIL MAY JUNE JULY AUGUST SEPTEMBER OCTOBER NOVEMBER DECEMBER".split()
HEBREW = [
    "ABIB ZIV SIVAN TAMMUZ AB ELUL ETHANIM BUL KISLEV TEBETH SHEBAT ADAR VEADAR".split(),
    "NISAN IYAR SIVAN TAMMUZ AB ELUL TISHRI HESHVAN KISLEV TEBETH SHEBAT ADAR VEADAR".split(),
]


def session(program, *stubs):
    basic = Session(devices={"C:": str(ORIGINAL)}, current_device="C:", input_streams=[], output_streams=[])
    basic.execute(f'LOAD "{program}"')
    for stub in stubs:
        basic.execute(stub)
    return basic


def screen(basic):
    return [b"".join(row).decode("cp437") for row in basic.get_chars()]


def numbers(pattern, text):
    match = re.search(pattern, text)
    return match and [int(group.replace(" ", "")) if group else 0 for group in match.groups()]


def run_calendar(basic, line, **variables):
    basic.execute("RUN")
    for name, value in variables.items():
        basic.execute(f"{name}={value!r}")
    basic.execute(f"GOTO {line}")
    return "\n".join(screen(basic))


def day_number(text):
    match = numbers(r"A\.M\. :.* AM\s+(\d+)", text)
    return match and match[0]


def read_conversion(text):
    """The Julian calendar date isn't recorded: 5% of the time it contradicts the original's own Julian day."""
    month_name, day, year = re.search(r"A\.M\. :\s+(\w+)\s+(\d+) ,\s+(-?\d+)", text).groups()
    month_names = re.findall(r"(?:SLIDING|FIXED|ISLAMIC|SELEUCID): \(\s*\d+\s*\)\s*(\D+?)\s+\d", text)
    hebrew = [int(year), HEBREW[int(year) > 3413].index(month_name) + 1, int(day)]
    priests = re.search(r"PRIESTLY CYCLE:(?:\s+(\d+)\s*-\w+/)?\s+(\d+)\s*-", text)
    cycle = r"\s*(-?\d+)\s*(?:\+\s+(\d+)\s+YEAR)?"
    jacob, moses = re.findall(r"JUBILEE YR: #" + cycle, text)
    islamic = numbers(r"ISLAMIC: \(\s*(\d+)\s*\).*?(\d+) , YEAR\s*(-?\d+)", text)
    seleucid = numbers(r"SELEUCID: \(\s*(\d+)\s*\)\D*(?:II)?\s+(\d+) ,\s+(\d+)", text)
    return {
        "day": day_number(text),
        "weekday": re.search(r"[A-Z]+DAY", text.split("\n")[1])[0].capitalize(),
        "hebrew": hebrew,
        "julianDay": numbers(r"(\d+) \.75", text)[0] + 0.75,
        "egyptianSliding": numbers(r"SLIDING: \(\s*(\d+)\s*\)\s+\w+\s+(\d+)", text),
        "egyptianFixed": numbers(r"FIXED: \(\s*(\d+)\s*\)\s+\w+\s+(\d+)\s+EPOCH #\s*(\d+)", text),
        "islamic": [islamic[2], islamic[0], islamic[1]],
        "seleucid": seleucid and [seleucid[2], seleucid[0], seleucid[1]],
        "olympiad": numbers(r"OLYMPIAD: #\s*(\d+) , YEAR\s+(\d)", text),
        "jubileeAfterJacob": [int(part or 0) for part in jacob],
        "jubileeAfterMoses": [int(part or 0) for part in moses],
        "sabbathYear": numbers(r"SABBATH YR: #" + cycle, text),
        # Hebrew, sliding Egyptian, fixed Egyptian, Islamic, and Seleucid if it's displayed
        "monthNames": [month_name, *month_names],
        "priests": [int(part) if part else None for part in priests.groups()],
    }


# The days on both sides of where something changes over.
EDGES = [
    # Egyptian epochs
    *[(-2781, 6, day) for day in (26, 27, 28)], *[(-1321, 7, day) for day in (7, 8, 9)],
    *[(140, 7, day) for day in (17, 18, 19)], *[(1600, 7, day) for day in (28, 29, 30)],
    # Olympiad years, in years with and without a leap day
    *[(year, 6, day) for year in (-589, -588, 30, 1992, 1993) for day in (20, 21, 22, 23)],
    # The earliest that Nisan can start
    *[(year, 3, day) for year in (-3946, -3945, -588, 30, 1992, 1993) for day in (6, 7, 8, 9)],
    # The exile, when the Hebrew month names changed
    *[(year, month, 1) for year in (-589, -588, -587) for month in (5, 7, 10, 11)],
    # The Seleucid era
    *[(year, month, day) for year in (-312, 445) for month in (3, 4) for day in range(1, 31, 3)],
]


def gregorian_entries(seed):
    pick = random.Random(seed)
    basic = session("CALONE.BAS", "7700 END", "31600 END")
    dates = EDGES[seed::4] + [
        (pick.choice([-pick.randint(1, 4001), pick.randint(1, 2100)]), pick.randint(1, 12), pick.randint(1, 28))
        for _ in range(150)
    ]
    entries = []
    for year, month, day in dates:
        text = run_calendar(basic, 12800, GM=month, GD=day, GY=year)
        entries.append({"gregorian": [year, month, day], **read_conversion(text)})
    return entries


def other_entries(kind):
    pick = random.Random(kind)
    number = pick.randint
    basic = session("CALONE.BAS", "7700 END", "31600 END")
    month_day_year = {
        "hebrew": (13800, ("HY", "HM", "HD"), lambda: (number(0, 6100), number(1, 12), number(1, 29))),
        "seleucid": (14900, ("SY", "SM", "SD"), lambda: (number(1, 755), number(1, 12), number(1, 29))),
        "islamic": (16535, ("IY", "IM", "IE"), lambda: (number(1, 1500), number(1, 12), number(1, 29))),
        # Whole days only. The original loses track of which day x.75 is on for all but recent dates.
        "julianDay": (16400, ("JD",), lambda: (number(260175, 2470000),)),
        # Sliding month and day, fixed month and day, epoch. The input's epochs are numbered one higher
        # than the ones on the screen and in the manual.
        "egyptian": (17500, ("EM", "ED", "EL", "EF", "EE"),
                     lambda: (number(1, 12), number(1, 30), number(1, 12), number(1, 30), number(2, 6))),
        # HM because the original sets MM to 4 where it must have meant the Hebrew month.
        "olympiad": (31000, ("OL", "YL", "HM"), lambda: (number(1, 700), number(1, 4), 4)),
    }
    line, names, sample = month_day_year[kind]
    entries = []
    while len(entries) < 100:
        values = sample()
        day = day_number(run_calendar(basic, line, **dict(zip(names, values))))
        if day is not None:
            entries.append({"input": values, "day": day})
    return entries


def new_moons(years):
    basic = session("MOONCVR.BAS", "13500 END")
    found = {}
    for year in years:
        basic.execute(f"36200 HY={year}")
        basic.execute("RUN")
        count = int(basic.get_variable("H!"))
        rows = [
            re.search(r"(\w{3}) (\d\d),\s*(-?\d+)\s*@ (\d\d):(\d\d)", row)
            for row in screen(basic)[7:7 + count]
        ]
        if all(rows):
            # Kept as printed, including days like "APR 0" and times like "24:58".
            found[year] = [
                [int(row[3]), [name[:3] for name in GREGORIAN].index(row[1]) + 1, int(row[2]), int(row[4]), int(row[5])]
                for row in rows
            ]
    return found


if __name__ == "__main__":
    years = sorted({1, 999, 1000, 1999, 2000, 3413, 4000, 4001, 5993, *random.Random(1).sample(range(1, 6100), 55)})
    kinds = ["hebrew", "seleucid", "islamic", "julianDay", "egyptian", "olympiad"]
    with ProcessPoolExecutor(max_workers=6) as pool:
        gregorian = pool.map(gregorian_entries, range(4))
        entries = pool.map(other_entries, kinds)
        moons = pool.map(new_moons, [years[i::2] for i in range(2)])
        sections = {
            "gregorian": [entry for batch in gregorian for entry in batch],
            **dict(zip(kinds, entries)),
            "newMoons": [{"year": year, "conjunctions": rows} for batch in moons for year, rows in batch.items()],
        }
    lines = [
        f"{json.dumps(name)}: [\n" + ",\n".join(json.dumps(entry, separators=(",", ":")) for entry in entries) + "\n]"
        for name, entries in sections.items()
    ]
    (HERE / "original-output.json").write_text("{\n" + ",\n".join(lines) + "\n}\n")
    print({name: len(entries) for name, entries in sections.items()})
