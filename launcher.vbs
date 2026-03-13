Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")

caminho = FSO.GetParentFolderName(WScript.ScriptFullName)

' Função para executar comando em background (silencioso)
Sub RunHidden(cmd)
    WshShell.Run cmd, 0, False
End Sub

' =================================
' MATAR PROCESSOS ANTIGOS
' =================================
RunHidden "taskkill /F /IM node.exe > """ & caminho & "\logs\node_kill.log"" 2>&1"
RunHidden "taskkill /F /IM python.exe > """ & caminho & "\logs\python_kill.log"" 2>&1"

' =================================
' CRIAR PASTAS
' =================================
If Not FSO.FolderExists(caminho & "\logs") Then FSO.CreateFolder(caminho & "\logs")
If Not FSO.FolderExists(caminho & "\uploads") Then FSO.CreateFolder(caminho & "\uploads")
If Not FSO.FolderExists(caminho & "\ai-service\uploads") Then FSO.CreateFolder(caminho & "\ai-service\uploads")

' =================================
' INICIAR AI SERVICE
' =================================
RunHidden "cmd /c cd """ & caminho & "\ai-service"" && venv\Scripts\python app.py > """ & caminho & "\logs\ai-service.log"" 2>&1"

' =================================
' ESPERAR AI SERVICE (/health)
' =================================
Set Http = CreateObject("MSXML2.XMLHTTP")
AIReady = False
t = 0
Do While Not AIReady And t < 30
    WScript.Sleep 1000
    On Error Resume Next
    Http.Open "GET", "http://localhost:5001/health", False
    Http.Send
    If Http.Status = 200 Then AIReady = True
    t = t + 1
Loop

If Not AIReady Then
    MsgBox "Erro: AI Service nao respondeu em 30 segundos.", vbCritical, "Erro"
    WScript.Quit
End If

' =================================
' DETECTAR PORTA LIVRE BACKEND (3001-4000)
' =================================
Function FindFreePort(startPort, endPort)
    Dim port
    For port = startPort To endPort
        On Error Resume Next
        Dim TcpConn
        Set TcpConn = CreateObject("WScript.Shell")
        ' tenta bind via netstat
        Set objExec = TcpConn.Exec("netstat -aon | findstr :" & port)
        Dim line
        line = objExec.StdOut.ReadAll
        If line = "" Then
            FindFreePort = port
            Exit Function
        End If
    Next
    FindFreePort = -1
End Function

BackendPort = FindFreePort(3001, 4000)
If BackendPort = -1 Then
    MsgBox "Erro: Nao encontrou porta livre para backend.", vbCritical, "Erro"
    WScript.Quit
End If

' =================================
' INICIAR BACKEND NODE
' =================================
RunHidden "cmd /c cd """ & caminho & "\server"" && set PORT=" & BackendPort & " && node index.js > """ & caminho & "\logs\backend.log"" 2>&1"

' =================================
' ESPERAR BACKEND (/api/ia/health)
' =================================
BackendReady = False
t = 0
Do While Not BackendReady And t < 30
    WScript.Sleep 1000
    On Error Resume Next
    Http.Open "GET", "http://localhost:" & BackendPort & "/api/ia/health", False
    Http.Send
    If Http.Status = 200 Then BackendReady = True
    t = t + 1
Loop

If Not BackendReady Then
    MsgBox "Erro: Backend nao respondeu em 30 segundos.", vbCritical, "Erro"
    WScript.Quit
End If

' =================================
' DETECTAR PORTA LIVRE FRONTEND (5173-5200)
' =================================
FrontendPort = FindFreePort(5173, 5200)
If FrontendPort = -1 Then
    MsgBox "Erro: Nao encontrou porta livre para frontend.", vbCritical, "Erro"
    WScript.Quit
End If

' =================================
' INICIAR FRONTEND VITE
' =================================
RunHidden "cmd /c cd """ & caminho & """ && set PORT=" & FrontendPort & " && npm run dev > """ & caminho & "\logs\frontend.log"" 2>&1"

' =================================
' ABRIR BROWSER
' =================================
WshShell.Run "http://localhost:" & FrontendPort, 1, False

MsgBox "Sistema iniciado com sucesso!", vbInformation, "Meu Super Pro"