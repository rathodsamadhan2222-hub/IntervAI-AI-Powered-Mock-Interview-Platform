# Authentication test database

The default authentication tests use SQLite and do not establish MySQL locking
or transaction behavior. The MySQL integration tests are opt-in and read only
`INTERVAI_TEST_MYSQL_URL`; they never fall back to the application's
`DATABASE_URL`. Configure it only for a dedicated disposable MySQL database
whose name matches `intervai_test_<suffix>`. Before creating an engine, the
tests require the `mysql+pymysql` driver, a `localhost`, `127.0.0.1`, or `::1`
host, that database-name convention, and no URL query options. The tests also
require the `users` and `auth_refresh_tokens` tables to use InnoDB. They create
only those missing schema tables and delete only the unique test user's token
and user rows afterward; they do not drop tables or run migrations.

Example PowerShell setup, substituting a disposable local database connection:

```powershell
$env:INTERVAI_TEST_MYSQL_URL = "mysql+pymysql://test_user:test_password@127.0.0.1:3306/intervai_test_auth"
python -m pytest -q tests/test_auth_tokens_mysql.py
```

The concurrency test sets and asserts `REPEATABLE READ`. It uses two request
threads and independent sessions/connections. The first request pauses after
its `SELECT ... FOR UPDATE` has acquired the token-row lock. The test confirms
the second locking read is issued on a different connection and that neither
request completes while the first holds the lock; it then releases the first
request and checks for one successful rotation, one rejected replay, family
revocation, and rejection of the descendant token. These assertions exercise
the intended contention only when run against disposable MySQL/InnoDB; they
have not been established by SQLite or by collection alone.

The transaction test replaces only the PyMySQL connection's `commit` method in
that test. It throws after SQLAlchemy has attempted its transaction commit and
flushed the replacement row, but before PyMySQL sends `COMMIT` to MySQL. A new
session verifies that closing the failed request rolled back both the old
token's update and the replacement insert. Retrying is valid for this
deliberately pre-commit failure. This does not simulate all possible commit
failures: if the server commits but the connection fails before the application
receives confirmation, the outcome is ambiguous to the caller and a retry may
look like token reuse even though the first rotation committed.

The URL checks are guardrails, not proof that the target is disposable.
`localhost` resolution can be reconfigured, local ports can be forwarded to
remote servers, and a local database with the required name may still be shared
or valuable. Confirm the target server, database, and test-only credentials
before setting the variable; never use production or existing development
credentials. The tests cannot establish disposability from a URL alone.

## Expired refresh-token cleanup proposal

No expired-token deletion is implemented or authorized by this test setup.
Retain the complete family while any member's signed refresh token could still
be accepted, including a safety margin for clock skew. Suggested starting
values for policy review are a 24-hour safety margin and 90-day audit retention.
After every token in a family has expired plus the approved margin, retain
minimal family/user identifiers and issue, expiry, and revocation timestamps
for the approved audit period; never retain raw tokens. Delete family state and
audit metadata only after that period, together, so replay detection and family
revocation remain available throughout their required retention. Choose and
approve the actual retention periods before implementing a cleanup job.
