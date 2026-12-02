<%@ Page Language="C#" AutoEventWireup="true"  CodeFile="Chaos.aspx.cs" Inherits="_Default" %>

<%@ Register Assembly="WebChart" Namespace="WebChart" TagPrefix="Web" %>

<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
    <title></title>
</head>
<body>
    <form id="form1" runat="server">
    <div>
        <table>
            <tr>
                <td>
                    <Web:ChartControl ID="ChartControl1" runat="server" BorderStyle="Outset" 
                        BorderWidth="5px" Height="500px" Width="1200px" Padding="20" 
                        ChartPadding="25" HasChartLegend="False" TopPadding="10">
                        <YAxisFont StringFormat="Near,Near,Character,LineLimit"></YAxisFont>
                        <XTitle StringFormat="Center,Near,Character,LineLimit" Font="Tahoma, 12pt" 
                            Text="Cycles (n)"></XTitle>
                        <XAxisFont StringFormat="Near,Near,Character,LineLimit"></XAxisFont>
                        <Background Color="LightSteelBlue"></Background>
                        <ChartTitle StringFormat="Center,Near,Character,LineLimit" Font="Tahoma, 12pt"></ChartTitle>
                        <Charts>
                            <Web:LineChart Name="ScatterChart1">
                                <DataLabels>
                                    <Border Color="Transparent" />
                                    <Background Color="Transparent" />
                                </DataLabels>
                            </Web:LineChart>
                        </Charts>
                        <YTitle StringFormat="Near,Near,Character,LineLimit" Font="Tahoma, 12pt" 
                            Text="x"></YTitle>
                    </Web:ChartControl>
                </td>
            </tr>
            <tr>
                <td>
                    <asp:Label ID="EquationLabel" runat="server" Text="Equation:" Font-Names="Tahoma" Font-Size="12pt" />
                    <asp:RadioButton ID="Eqn1Button" runat="server" 
                        Text="x<sub>n+1</sub> = rx<sub>n</sub>(1-x<sub>n</sub>)" Font-Names="Tahoma" 
                        Font-Size="12pt" GroupName="Equations" 
                        oncheckedchanged="EqnButton_CheckedChanged" AutoPostBack="True" />
                    &nbsp;&nbsp;&nbsp;
                    <asp:RadioButton ID="Eqn2Button" runat="server" 
                        Text="x<sub>n+1</sub> = x<sub>n</sub>e<sup>r(1-x<sub>n</sub>/k)</sup>" 
                        Font-Names="Tahoma" Font-Size="12pt" GroupName="Equations" 
                        oncheckedchanged="EqnButton_CheckedChanged" AutoPostBack="True" />
                </td>
            </tr>
            <tr>
                <td>
                    <asp:Label ID="RLabel" runat="server" Text="r:" Font-Names="Tahoma" Font-Size="12pt" />
                    <asp:TextBox ID="RText" runat="server" Font-Names="Tahoma" Font-Size="12pt" Width="100px" />
                    &nbsp;&nbsp;&nbsp;
                    <asp:Label ID="KLabel" runat="server" Text="k:" Font-Names="Tahoma" Font-Size="12pt" />
                    <asp:TextBox ID="KText" runat="server" Font-Names="Tahoma" Font-Size="12pt" Width="100px" />
                    &nbsp;&nbsp;&nbsp;
                    <asp:Label ID="CyclesLabel" runat="server" Text="Number of cycles:" Font-Names="Tahoma" Font-Size="12pt" />
                    <asp:TextBox ID="CyclesText" runat="server" Font-Names="Tahoma" Font-Size="12pt" Width="50px" />
                    &nbsp;&nbsp;&nbsp;
                    <asp:Label ID="X0Label" runat="server" Text="x<sub>0</sub>:" Font-Names="Tahoma" Font-Size="12pt" />
                    <asp:TextBox ID="X0Text" runat="server" Font-Names="Tahoma" Font-Size="12pt" Width="50px" />
                </td>
            </tr>
            <tr>
                <td>
                    <asp:Button ID="GraphButton" runat="server" Text="Graph It!" 
                        onclick="GraphButton_Click" Font-Names="Tahoma" Font-Size="12pt" />
                </td>
            </tr>
        </table>
    </div>
    </form>
</body>
</html>
