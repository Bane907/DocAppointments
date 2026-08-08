using Microsoft.EntityFrameworkCore;
using TokenRegisterApp.Data;
using TokenRegisterApp.Services;

var builder = WebApplication.CreateBuilder(args);

// 1. Add services (Database, Controllers)
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite("Data Source=clinic_queue.db"));

builder.Services.AddScoped<QueueService>();
builder.Services.AddControllers();

var app = builder.Build();

// Ensure Database exists locally on launch
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

// 2. Map static files and index.html
app.UseDefaultFiles(); // <-- Looks for index.html in wwwroot and serves it at "/"
app.UseStaticFiles();  // <-- Enables serving files from wwwroot (css, js, images)

app.MapControllers();  // <-- Maps your /api/queue API endpoints

app.Run("http://localhost:5000");