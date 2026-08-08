using Microsoft.EntityFrameworkCore;
using TokenRegisterApp.Data;
using TokenRegisterApp.Models;

namespace TokenRegisterApp.Services;

public class QueueService
{
    private readonly AppDbContext _db;

    public QueueService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Appointment>> GetTodayQueueAsync()
    {
        var today = DateTime.Now.ToString("yyyy-MM-dd");
        return await _db.Appointments
            .Where(a => a.DateStr == today)
            .OrderByDescending(a => a.Token)
            .ToListAsync();
    }

    public async Task<Appointment> AddPatientAsync(string name, string? phone, string? note)
    {
        var today = DateTime.Now.ToString("yyyy-MM-dd");

        // Lock/Query highest token for today
        var maxToken = await _db.Appointments
            .Where(a => a.DateStr == today)
            .MaxAsync(a => (int?)a.Token) ?? 0;

        var appointment = new Appointment
        {
            DateStr = today,
            Token = maxToken + 1,
            Name = name.Trim(),
            Phone = phone?.Trim(),
            Note = note?.Trim(),
            Status = "waiting",
            AddedAt = DateTime.Now,
            UpdatedAt = DateTime.Now
        };

        _db.Appointments.Add(appointment);
        await _db.SaveChangesAsync();
        return appointment;
    }

    public async Task<bool> UpdateStatusAsync(string id, string newStatus)
    {
        var item = await _db.Appointments.FindAsync(id);
        if (item == null) return false;

        item.Status = newStatus;
        item.UpdatedAt = DateTime.Now;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteEntryAsync(string id)
    {
        var item = await _db.Appointments.FindAsync(id);
        if (item == null) return false;

        _db.Appointments.Remove(item);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAllAsync()
    {
        var today = DateTime.Now.ToString("yyyy-MM-dd");
        var todayAppointments = await _db.Appointments
            .Where(a => a.DateStr == today)
            .ToListAsync();

        if (!todayAppointments.Any()) return true;

        _db.Appointments.RemoveRange(todayAppointments);
        await _db.SaveChangesAsync();
        return true;
    }
}