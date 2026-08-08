using Microsoft.EntityFrameworkCore;
using System.Reflection.Emit;
using TokenRegisterApp.Models;

namespace TokenRegisterApp.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Appointment> Appointments => Set<Appointment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Appointment>()
            .HasIndex(a => new { a.DateStr, a.Token });
    }
}