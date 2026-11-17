using System.ComponentModel.DataAnnotations;

public class ContactViewModel
{
    [Required(ErrorMessage = "Name is required."), StringLength(100, ErrorMessage = "Name must be 100 characters or fewer.")]
    public string Name { get; set; }

    [Required(ErrorMessage = "Email is required."), EmailAddress(ErrorMessage = "Enter a valid email address."), StringLength(254)]
    public string Email { get; set; }

    [Required(ErrorMessage = "Subject is required."), StringLength(150, ErrorMessage = "Subject must be 150 characters or fewer.")]
    public string Subject { get; set; }

    [Required(ErrorMessage = "Message is required."), StringLength(5000, ErrorMessage = "Message must be 5000 characters or fewer.")]
    public string Message { get; set; }
}
