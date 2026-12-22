from pathlib import Path
from pglast import parse_sql

for folder in (Path("supabase/migrations"), Path("supabase/tests")):
    for path in sorted(folder.glob("*.sql")):
        source = path.read_text(encoding="utf-8")
        # psql meta-commands (for example \\set) are not PostgreSQL SQL.
        # Ignore those standalone client directives before parsing the SQL body.
        sql = "\n".join(
            line for line in source.splitlines()
            if not line.lstrip().startswith("\\")
        )
        print(f"Parsing PostgreSQL SQL: {path}", flush=True)
        parse_sql(sql)
        print(f"PostgreSQL syntax parsed: {path}", flush=True)
