using System;
using System.Collections.Generic;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;
using WebChart;

public partial class _Default : System.Web.UI.Page 
{
    protected void Page_Load(object sender, EventArgs e)
    {
        if (!IsPostBack)
        {
            // Initialize values.
            RText.Text = "3.0";
            KText.Text = "1.0";
            CyclesText.Text = "100";
            X0Text.Text = "0.1";
            Eqn1Button.Checked = true;
            KLabel.Visible = false;
            KText.Visible = false;
        }

        // Show the chart.
        GraphButton_Click(null, null);
    }

    protected void GraphButton_Click(object sender, EventArgs e)
    {
        // Clear the existing chart.
        LineChart chart = (LineChart)ChartControl1.Charts.FindChart("ScatterChart1");
        chart.Data.Clear();

        // Get the parameters.
        float x = float.Parse(X0Text.Text);
        float r = float.Parse(RText.Text);
        float k = float.Parse(KText.Text);
        int cycles = int.Parse(CyclesText.Text);

        ChartControl1.XValuesInterval = cycles / 10;

        // Add the x0 value to the chart.
        chart.Data.Add(new ChartPoint("0", x));

        // Compute the values x1 through xn and add them to the chart.
        for (int i = 1; i <= cycles; i++)
        {
            if (Eqn1Button.Checked) // using the logistic model
                x = r * x * (1 - x);
            else // using the Ricker model
                x = x * (float)Math.Exp(r * (1 - x / k));
            chart.Data.Add(new ChartPoint(i.ToString(), x));
        }

        // Show the chart.
        ChartControl1.RedrawChart();
    }

    protected void EqnButton_CheckedChanged(object sender, EventArgs e)
    {
        if (Eqn1Button.Checked)
        {
            KLabel.Visible = false;
            KText.Visible = false;
        }
        else
        {
            KLabel.Visible = true;
            KText.Visible = true;
        }
    }
}
