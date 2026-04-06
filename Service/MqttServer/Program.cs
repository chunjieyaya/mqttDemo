using MQTTnet;
using MQTTnet.Server;
using System.Text;

Console.WriteLine("MQTT 服务器正在启动...");

var optionsBuilder = new MqttServerOptionsBuilder()
    .WithDefaultEndpointPort(1883);

var mqttServer = new MqttFactory().CreateMqttServer();

mqttServer.UseClientConnectedHandler(e =>
{
    Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] 客户端已连接: {e.ClientId}");
    return Task.CompletedTask;
});

mqttServer.UseClientDisconnectedHandler(e =>
{
    Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] 客户端已断开: {e.ClientId}");
    return Task.CompletedTask;
});

mqttServer.UseApplicationMessageReceivedHandler(e =>
{
    try
    {
        var topic = e.ApplicationMessage.Topic;
        var payload = e.ApplicationMessage.Payload != null 
            ? Encoding.UTF8.GetString(e.ApplicationMessage.Payload) 
            : "(空)";
        
        Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] 收到消息 - 主题: {topic}, 内容: {payload}");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[{DateTime.Now:HH:mm:ss}] 处理消息错误: {ex.Message}");
    }
    return Task.CompletedTask;
});

try
{
    await mqttServer.StartAsync(optionsBuilder.Build());
    Console.WriteLine("========================================");
    Console.WriteLine("MQTT 服务器已启动!");
    Console.WriteLine("监听端口: 1883");
    Console.WriteLine("按 Ctrl+C 停止服务器");
    Console.WriteLine("========================================");
}
catch (Exception ex)
{
    Console.WriteLine($"启动服务器失败: {ex.Message}");
    return;
}

var cancellationTokenSource = new CancellationTokenSource();
Console.CancelKeyPress += (sender, e) =>
{
    Console.WriteLine("\n正在停止服务器...");
    cancellationTokenSource.Cancel();
    e.Cancel = true;
};

try
{
    await Task.Delay(-1, cancellationTokenSource.Token);
}
catch (OperationCanceledException)
{
}

await mqttServer.StopAsync();
Console.WriteLine("MQTT 服务器已停止");
