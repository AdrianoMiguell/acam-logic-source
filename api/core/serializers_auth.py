from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()

class RegistroSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'password', 'password_confirm', 'perfil']
        read_only_fields = ['id']

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'As senhas não coincidem.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

class UsuarioMeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'perfil', 'socio_id', 'is_active', 'date_joined']
        read_only_fields = fields

class UsuarioGerenciamentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'perfil', 'is_active', 'is_staff', 'socio', 'date_joined'
        ]
        read_only_fields = ['id', 'date_joined']

    def update(self, instance, validated_data):
        # Se mudar o perfil para ADMIN, opcionalmente define is_staff como True
        perfil = validated_data.get('perfil', instance.perfil)
        if perfil == 'ADMIN':
            validated_data.setdefault('is_staff', True)
        elif perfil == 'SOCIO':
            validated_data.setdefault('is_staff', False)
        return super().update(instance, validated_data)
