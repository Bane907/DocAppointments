using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TokenRegisterApp.Services;

namespace TokenRegisterApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public class QueueController : ControllerBase
{
    private readonly QueueService _queueService;

    public QueueController(QueueService queueService)
    {
        _queueService = queueService;
    }

    [HttpGet]
    public async Task<IActionResult> GetQueue()
    {
        var queue = await _queueService.GetTodayQueueAsync();
        return Ok(queue);
    }

    [HttpPost]
    public async Task<IActionResult> AddPatient([FromBody] CreateAppointmentDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest("Patient name is required.");

        var created = await _queueService.AddPatientAsync(dto.Name, dto.Phone, dto.Note);
        return Ok(created);
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusDto dto)
    {
        var result = await _queueService.UpdateStatusAsync(id, dto.Status);
        return result ? Ok() : NotFound();
    }

    [HttpDelete]
    public async Task<IActionResult> DeleteAll()
    {
        var result = await _queueService.DeleteAllAsync();
        return result ? Ok() : BadRequest();
    }
}

public record CreateAppointmentDto(string Name, string? Phone, string? Note);
public record UpdateStatusDto(string Status);