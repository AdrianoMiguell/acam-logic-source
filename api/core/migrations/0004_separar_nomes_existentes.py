from django.db import migrations


def separar_nomes(apps, schema_editor):
    Usuario = apps.get_model('core', 'UsuarioCustom')
    for u in Usuario.objects.all():
        if u.first_name or u.last_name:
            continue
        partes = (u.username or '').split()
        if not partes:
            continue
        u.first_name = partes[0]
        u.last_name = ' '.join(partes[1:])
        u.save(update_fields=['first_name', 'last_name'])


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0003_dados_pessoais_usuario'),
    ]

    operations = [
        migrations.RunPython(separar_nomes, migrations.RunPython.noop),
    ]
