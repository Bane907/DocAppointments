# Token Register

A daily patient token queue for a clinic's front desk.
ASP.NET Core (.NET 10), Entity Framework Core and SQLite.

- Add a patient and assign the next token for the day
- Update a patient's queue status
- Clear the day's queue

## Run

```
cd docapp
dotnet run
```

Then open http://localhost:5000. The database is created on first run.

**Note:** there is no login, so run it only on a trusted local machine.
