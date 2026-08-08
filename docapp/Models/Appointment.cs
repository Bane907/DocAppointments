using System.ComponentModel.DataAnnotations;

namespace TokenRegisterApp.Models;

public class Appointment
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string DateStr { get; set; } = DateTime.Now.ToString("yyyy-MM-dd");
    public int Token { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Note { get; set; }

    // "waiting", "progress", "done", "cancelled"
    public string Status { get; set; } = "waiting";
    public DateTime AddedAt { get; set; } = DateTime.Now;
    public DateTime UpdatedAt { get; set; } = DateTime.Now;
}