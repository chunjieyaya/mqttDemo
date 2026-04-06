using System.Text.Json.Serialization;

namespace TestMqtt;

public class MqttConfig
{
    [JsonPropertyName("server")]
    public string Server { get; set; } = "localhost";

    [JsonPropertyName("port")]
    public int Port { get; set; } = 1883;

    [JsonPropertyName("username")]
    public string Username { get; set; } = "";

    [JsonPropertyName("password")]
    public string Password { get; set; } = "";

    [JsonPropertyName("subscriptions")]
    public List<string> Subscriptions { get; set; } = new List<string>();
}
